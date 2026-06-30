import { ApiPropertyOptional, PartialType, OmitType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['senha'] as const)) {
  @ApiPropertyOptional({ description: 'Ativar/desativar usuário' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
