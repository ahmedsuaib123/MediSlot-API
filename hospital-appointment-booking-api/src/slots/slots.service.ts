import {Injectable,BadRequestException,NotFoundException,ConflictException,ForbiddenException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Slots, SlotStatus } from './entities/slots.entity.js';
import { CreateSlotDto } from './dtos/create-slot.dto.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';
import { UpdateSlotDto } from './dtos/update-slot.dto.js';
import { UserRole } from '../users/entities/users.entity.js';
import { Appointments } from '../appointments/entities/appointments.entity.js';

type AuthenticatedUser = {
  id: number;
  email: string;
  role: UserRole;
};

@Injectable()
export class SlotsService {
  constructor(
    @InjectRepository(Slots)
    private readonly slotRepo: Repository<Slots>,

    @InjectRepository(Doctors)
    private readonly doctorRepo: Repository<Doctors>,

    @InjectRepository(Appointments)
    private readonly appointmentRepo: Repository<Appointments>,

    private readonly dataSource: DataSource,
  ) {}

  private getDhakaDateTime(): string {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date());

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );

    return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
  }

  private getSlotDateTime(date: string, time: string): string {
    return `${date}T${time.slice(0, 5)}`;
  }

  private isFutureSlot(slot: Slots): boolean {
    return (
      this.getSlotDateTime(slot.slotDate, slot.start_time) >
      this.getDhakaDateTime()
    );
  }

  private validateFutureSlot(date: string, startTime: string): void {
    if (
      this.getSlotDateTime(date, startTime) <=
      this.getDhakaDateTime()
    ) {
      throw new BadRequestException(
        'Slot date and start time must be in the future',
      );
    }
  }

  private formatSlot(slot: Slots) {
    return {
      slotid: slot.slotid,
      doctorid: slot.doctor.doctorid,
      doctorname: slot.doctor.user.fullname,
      slotDate: slot.slotDate,
      start_time: slot.start_time,
      end_time: slot.end_time,
      status: slot.status,
    };
  }

  private async getAuthorizedDoctor(
    currentUser: AuthenticatedUser,
    doctorId?: number,
  ): Promise<Doctors> {
    let doctor: Doctors | null = null;

    if (currentUser.role === UserRole.ADMIN) {
      if (!doctorId) {
        throw new BadRequestException('Doctor ID is required');
      }

      doctor = await this.doctorRepo.findOne({
        where: {
          doctorid: doctorId,
        },
        relations: {
          user: true,
        },
      });
    } else if (currentUser.role === UserRole.DOCTOR) {
      doctor = await this.doctorRepo.findOne({
        where: {
          user: {
            userid: currentUser.id,
          },
        },
        relations: {
          user: true,
        },
      });

      if (
        doctor &&
        doctorId &&
        Number(doctorId) !== doctor.doctorid
      ) {
        throw new ForbiddenException(
          'You Cannot Manage Another Doctor Profile',
        );
      }
    } else {
      throw new ForbiddenException(
        'You Are Not Allowed to Manage Slots',
      );
    }

    if (!doctor) {
      throw new NotFoundException('Doctor Profile Not Found');
    }

    if (!doctor.user.isActive || !doctor.user.isEmailVerified) {
      throw new ForbiddenException(
        'Only Active and Verified Doctors Can Manage Slots',
      );
    }

    return doctor;
  }

  private async lockDoctorDate(
    manager: import('typeorm').EntityManager,
    doctorId: number,
    date: string,
  ): Promise<void> {
    await manager.query(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [`slot:${doctorId}:${date}`],
    );
  }

  private async checkOverlappingSlot(
    repository: Repository<Slots>,
    doctorId: number,
    date: string,
    startTime: string,
    endTime: string,
    excludeSlotId?: number,
  ): Promise<void> {
    const existingSlots = await repository.find({
      where: {
        doctor: {
          doctorid: doctorId,
        },
        slotDate: date,
      },
    });

    const overlappingSlot = existingSlots.some(
      (existing) =>
        existing.slotid !== excludeSlotId &&
        startTime < existing.end_time &&
        endTime > existing.start_time,
    );

    if (overlappingSlot) {
      throw new ConflictException(
        'Doctor Already Has a Slot at This Time',
      );
    }
  }

  async createSlot(
    slot: CreateSlotDto,
    currentUser: AuthenticatedUser,
  ) {
    const doctor = await this.getAuthorizedDoctor(
      currentUser,
      slot.doctorId,
    );

    if (slot.start_time >= slot.end_time) {
      throw new BadRequestException(
        'End time must be after start time',
      );
    }

    this.validateFutureSlot(slot.slotDate, slot.start_time);

    return this.dataSource.transaction(async (manager) => {
      await this.lockDoctorDate(
        manager,
        doctor.doctorid,
        slot.slotDate,
      );

      const transactionSlotRepo = manager.getRepository(Slots);

      await this.checkOverlappingSlot(
        transactionSlotRepo,
        doctor.doctorid,
        slot.slotDate,
        slot.start_time,
        slot.end_time,
      );

      const slotObj = transactionSlotRepo.create({
        slotDate: slot.slotDate,
        start_time: slot.start_time,
        end_time: slot.end_time,
        status: SlotStatus.AVAILABLE,
        doctor: {
          doctorid: doctor.doctorid,
        } as Doctors,
      });

      const savedSlot = await transactionSlotRepo.save(slotObj);

      const createdSlot = await transactionSlotRepo.findOne({
        where: {
          slotid: savedSlot.slotid,
        },
        relations: {
          doctor: {
            user: true,
          },
        },
      });

      if (!createdSlot) {
        throw new NotFoundException(
          'Created Slot Could Not Be Retrieved',
        );
      }

      return this.formatSlot(createdSlot);
    });
  }

  async getAllSlots() {
    const slots = await this.slotRepo.find({
      relations: {
        doctor: {
          user: true,
        },
      },
      select: {
        slotid: true,
        slotDate: true,
        start_time: true,
        end_time: true,
        status: true,
        doctor: {
          doctorid: true,
          user: {
            fullname: true,
          },
        },
      },
    });

    if (slots.length === 0) {
      return 'No Slots Found';
    }

    return slots.map((slot) => this.formatSlot(slot));
  }

  async getSlotById(id: number) {
    const slot = await this.slotRepo.findOne({
      where: {
        slotid: id,
      },
      relations: {
        doctor: {
          user: true,
        },
      },
      select: {
        slotid: true,
        slotDate: true,
        start_time: true,
        end_time: true,
        status: true,
        doctor: {
          doctorid: true,
          user: {
            fullname: true,
          },
        },
      },
    });

    if (!slot) {
      throw new NotFoundException('Slot Not Found');
    }

    return this.formatSlot(slot);
  }

  async getSlotsByDoctorId(doctorId: number) {
    const slots = await this.slotRepo.find({
      where: {
        doctor: {
          doctorid: doctorId,
        },
      },
      relations: {
        doctor: {
          user: true,
        },
      },
      select: {
        slotid: true,
        slotDate: true,
        start_time: true,
        end_time: true,
        status: true,
        doctor: {
          doctorid: true,
          user: {
            fullname: true,
          },
        },
      },
    });

    if (slots.length === 0) {
      return 'No Slots Found For This Doctor';
    }

    return slots.map((slot) => this.formatSlot(slot));
  }

  async getAvailableSlotsByDoctorId(doctorId: number) {
    const slots = await this.slotRepo.find({
      where: {
        doctor: {
          doctorid: doctorId,
        },
        status: SlotStatus.AVAILABLE,
      },
      relations: {
        doctor: {
          user: true,
        },
      },
      select: {
        slotid: true,
        slotDate: true,
        start_time: true,
        end_time: true,
        status: true,
        doctor: {
          doctorid: true,
          user: {
            fullname: true,
          },
        },
      },
    });

    const futureSlots = slots
      .filter((slot) => this.isFutureSlot(slot))
      .sort((a, b) =>
        this.getSlotDateTime(a.slotDate, a.start_time).localeCompare(
          this.getSlotDateTime(b.slotDate, b.start_time),
        ),
      );

    if (futureSlots.length === 0) {
      return 'No Available Slots Found for this Doctor';
    }

    return futureSlots.map((slot) => this.formatSlot(slot));
  }

  async getBookedSlotsByDoctorId(doctorId: number) {
    const slots = await this.slotRepo.find({
      where: {
        doctor: {
          doctorid: doctorId,
        },
        status: SlotStatus.BOOKED,
      },
      relations: {
        doctor: {
          user: true,
        },
      },
      select: {
        slotid: true,
        slotDate: true,
        start_time: true,
        end_time: true,
        status: true,
        doctor: {
          doctorid: true,
          user: {
            fullname: true,
          },
        },
      },
    });

    if (slots.length === 0) {
      return 'No Booked Slots Found for this Doctor';
    }

    return slots.map((slot) => this.formatSlot(slot));
  }

<<<<<<< HEAD
    async updateSlot(id: number, slot: UpdateSlotDto) {
        try {
            const existingSlot = await this.slotRepo.findOne({
    where: {
        slotid: id,
    },
    relations: {
        doctor: true,
    },
});
=======
  async getAllAvailableSlots() {
    const slots = await this.slotRepo.find({
      where: {
        status: SlotStatus.AVAILABLE,
      },
      relations: {
        doctor: {
          user: true,
        },
      },
    });
>>>>>>> d974462 (Updated)

    const futureSlots = slots
      .filter((slot) => this.isFutureSlot(slot))
      .sort((a, b) =>
        this.getSlotDateTime(a.slotDate, a.start_time).localeCompare(
          this.getSlotDateTime(b.slotDate, b.start_time),
        ),
      );

    if (futureSlots.length === 0) {
      return 'No Available Slots Found';
    }

    return futureSlots.map((slot) => this.formatSlot(slot));
  }

  async getAllBookedSlots() {
    const slots = await this.slotRepo.find({
      where: {
        status: SlotStatus.BOOKED,
      },
      relations: {
        doctor: {
          user: true,
        },
      },
    });

    if (slots.length === 0) {
      return 'No Booked Slots Found';
    }

    return slots.map((slot) => this.formatSlot(slot));
  }

  async deleteSlot(
    id: number,
    currentUser: AuthenticatedUser,
  ): Promise<string> {
    return this.dataSource.transaction(async (manager) => {
      const transactionSlotRepo = manager.getRepository(Slots);
      const transactionAppointmentRepo =
        manager.getRepository(Appointments);

      // Lock only the slot row to avoid PostgreSQL LEFT JOIN locking errors.
      await manager.query(
        'SELECT slotid FROM slots WHERE slotid = $1 FOR UPDATE',
        [id],
      );

      const slot = await transactionSlotRepo.findOne({
        where: {
          slotid: id,
        },
        relations: {
          doctor: {
            user: true,
          },
        },
      });

      if (!slot) {
        throw new NotFoundException('Slot Not Found');
      }

      await this.getAuthorizedDoctor(
        currentUser,
        slot.doctor.doctorid,
      );

      await this.lockDoctorDate(
        manager,
        slot.doctor.doctorid,
        slot.slotDate,
      );

      const appointmentCount = await transactionAppointmentRepo.count({
        where: {
          slot: {
            slotid: id,
          },
        },
      });

      if (appointmentCount > 0) {
        throw new ConflictException(
          'This Slot Has Appointment History and Cannot Be Deleted',
        );
      }

      if (slot.status !== SlotStatus.AVAILABLE) {
        throw new ConflictException(
          'Only Available Slots Without Appointments Can Be Deleted',
        );
      }

      await transactionSlotRepo.remove(slot);

      return 'Slot Deleted Successfully';
    });
  }

  async updateSlot(
    id: number,
    slot: UpdateSlotDto,
    currentUser: AuthenticatedUser,
  ) {
    if (Object.keys(slot).length === 0) {
      throw new BadRequestException(
        'At Least One Field Is Required to Update a Slot',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const transactionSlotRepo = manager.getRepository(Slots);
      const transactionAppointmentRepo =
        manager.getRepository(Appointments);

      // Lock only the slot row to avoid PostgreSQL LEFT JOIN locking errors.
      await manager.query(
        'SELECT slotid FROM slots WHERE slotid = $1 FOR UPDATE',
        [id],
      );

      const existingSlot = await transactionSlotRepo.findOne({
        where: {
          slotid: id,
        },
        relations: {
          doctor: {
            user: true,
          },
        },
      });

      if (!existingSlot) {
        throw new NotFoundException('Slot Not Found');
      }

      await this.getAuthorizedDoctor(
        currentUser,
        existingSlot.doctor.doctorid,
      );

      if (existingSlot.status !== SlotStatus.AVAILABLE) {
        throw new ConflictException(
          'Booked Slot Cannot Be Updated',
        );
      }

      const newDate = slot.slotDate ?? existingSlot.slotDate;
      const newStartTime =
        slot.start_time ?? existingSlot.start_time;
      const newEndTime =
        slot.end_time ?? existingSlot.end_time;

      if (newStartTime >= newEndTime) {
        throw new BadRequestException(
          'End time must be after start time',
        );
      }

      this.validateFutureSlot(newDate, newStartTime);

      const datesToLock = [
        ...new Set([existingSlot.slotDate, newDate]),
      ].sort();

      for (const date of datesToLock) {
        await this.lockDoctorDate(
          manager,
          existingSlot.doctor.doctorid,
          date,
        );
      }

      const appointmentCount = await transactionAppointmentRepo.count({
        where: {
          slot: {
            slotid: id,
          },
        },
      });

      if (appointmentCount > 0) {
        throw new ConflictException(
          'This Slot Has Appointment History and Cannot Be Updated',
        );
      }

      await this.checkOverlappingSlot(
        transactionSlotRepo,
        existingSlot.doctor.doctorid,
        newDate,
        newStartTime,
        newEndTime,
        id,
      );

      existingSlot.slotDate = newDate;
      existingSlot.start_time = newStartTime;
      existingSlot.end_time = newEndTime;

      const updatedSlot = await transactionSlotRepo.save(existingSlot);

      const refreshedSlot = await transactionSlotRepo.findOne({
        where: {
          slotid: updatedSlot.slotid,
        },
        relations: {
          doctor: {
            user: true,
          },
        },
      });

      if (!refreshedSlot) {
        throw new NotFoundException(
          'Updated Slot Could Not Be Retrieved',
        );
      }

      return this.formatSlot(refreshedSlot);
    });
  }
}
