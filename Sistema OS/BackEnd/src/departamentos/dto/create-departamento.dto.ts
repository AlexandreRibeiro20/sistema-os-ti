import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateDepartamentoDto {
  @ApiProperty({ example: 'Secretaria de Educação', description: 'Nome do departamento' })
  @IsString()
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  nome: string;

  @ApiPropertyOptional({ example: 'SEMED', description: 'Sigla/abreviação' })
  @IsOptional()
  @IsString()
  sigla?: string;

  @ApiPropertyOptional({ description: 'Descrição do departamento' })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiPropertyOptional({ example: 'João Silva', description: 'Nome do responsável' })
  @IsOptional()
  @IsString()
  responsavel?: string;

  @ApiPropertyOptional({ example: '(69) 3000-0000', description: 'Telefone' })
  @IsOptional()
  @IsString()
  telefone?: string;

  @ApiPropertyOptional({ example: 'educacao@prefeitura.gov.br', description: 'E-mail do setor' })
  @IsOptional()
  @IsEmail({}, { message: 'E-mail inválido' })
  email?: string;
}
