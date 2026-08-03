import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'João Silva', description: 'Nome completo do usuário' })
  @IsString()
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  nome: string;

  @ApiPropertyOptional({ example: '12345678901', description: 'CPF do usuário' })
  @IsOptional()
  @IsString()
  cpf?: string;

  @ApiProperty({ example: 'joao.silva@prefeitura.gov.br', description: 'E-mail institucional' })
  @IsEmail({}, { message: 'E-mail inválido' })
  @IsNotEmpty({ message: 'E-mail é obrigatório' })
  email: string;

  @ApiProperty({
    example: 'Senha@123',
    description: 'Senha (mín. 8 chars, 1 maiúscula, 1 número, 1 especial)',
  })
  @IsString()
  @IsNotEmpty({ message: 'Senha é obrigatória' })
  @MinLength(8, { message: 'Senha deve ter no mínimo 8 caracteres' })
  @Matches(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])/, {
    message: 'Senha deve conter pelo menos 1 letra maiúscula, 1 número e 1 caractere especial',
  })
  senha: string;

  @ApiPropertyOptional({ example: '(69) 99999-9999', description: 'Telefone de contato' })
  @IsOptional()
  @IsString()
  telefone?: string;

  @ApiPropertyOptional({ example: 'Analista Administrativo', description: 'Cargo do servidor' })
  @IsOptional()
  @IsString()
  cargo?: string;

  @ApiPropertyOptional({ example: '123456', description: 'Matrícula funcional' })
  @IsOptional()
  @IsString()
  matricula?: string;

  @ApiProperty({ description: 'ID do perfil de acesso (Role)' })
  @IsUUID('4', { message: 'roleId inválido' })
  @IsNotEmpty({ message: 'Perfil de acesso é obrigatório' })
  roleId: string;

  @ApiPropertyOptional({ description: 'ID do departamento' })
  @IsOptional()
  @IsUUID('4', { message: 'departamentoId inválido' })
  departamentoId?: string;
}
