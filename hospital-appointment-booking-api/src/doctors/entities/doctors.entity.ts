import {Column,CreateDateColumn,Entity,JoinColumn,OneToOne,PrimaryGeneratedColumn,UpdateDateColumn} from 'typeorm';
import { Users } from '../../users/entities/users.entity.js';
import type { Relation } from 'typeorm';

@Entity('doctors')
export class Doctors {
  @PrimaryGeneratedColumn()
  doctorid: number;

  @OneToOne(() => Users, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'userid',
  })
  user: Relation<Users>;

  @Column({
    type: 'varchar',
    length: 50,
  })
  specialization: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string | number) => Number(value),
    },
  })
  consultationFee: number;

  @Column({
    type: 'int',
  })
  experienceYear: number;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
  })
  created_at: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamp',
  })
  updated_at: Date;
}
