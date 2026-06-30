import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export enum TipoEquipamento {
  COMPUTADOR = 'COMPUTADOR',
  NOTEBOOK = 'NOTEBOOK',
  IMPRESSORA = 'IMPRESSORA',
  SWITCH = 'SWITCH',
  ROTEADOR = 'ROTEADOR',
  NOBREAK = 'NOBREAK',
  MONITOR = 'MONITOR',
  TECLADO = 'TECLADO',
  MOUSE = 'MOUSE',
  SERVIDOR = 'SERVIDOR',
  TELEFONE = 'TELEFONE',
  PROJETOR = 'PROJETOR',
  OUTRO = 'OUTRO',
}

export enum StatusEquipamento {
  ATIVO = 'ATIVO',
  INATIVO = 'INATIVO',
  EM_MANUTENCAO = 'EM_MANUTENCAO',
  DESCARTADO = 'DESCARTADO',
  EMPRESTADO = 'EMPRESTADO',
}

export class CreateEquipamentoDto {
  @ApiPropertyOptional({ example: 'TI-000123', description: 'Numero de patrimonio' })
  @IsOptional()
  @IsString()
  patrimonio?: string | null;

  @ApiPropertyOptional({ example: 'SN123456789', description: 'Numero de serie' })
  @IsOptional()
  @IsString()
  serial?: string | null;

  @ApiProperty({ enum: TipoEquipamento, example: TipoEquipamento.COMPUTADOR })
  @IsEnum(TipoEquipamento, { message: 'Tipo de equipamento invalido' })
  tipo: TipoEquipamento;

  @ApiProperty({ example: 'Dell', description: 'Marca do equipamento' })
  @IsString()
  @IsNotEmpty({ message: 'Marca e obrigatoria' })
  marca: string;

  @ApiProperty({ example: 'OptiPlex 3090', description: 'Modelo do equipamento' })
  @IsString()
  @IsNotEmpty({ message: 'Modelo e obrigatorio' })
  modelo: string;

  @ApiPropertyOptional({ description: 'Especificacoes tecnicas (processador, RAM, HD, etc.)' })
  @IsOptional()
  @IsString()
  especificacoes?: string | null;

  @ApiPropertyOptional({ enum: StatusEquipamento, default: StatusEquipamento.ATIVO })
  @IsOptional()
  @IsEnum(StatusEquipamento)
  status?: StatusEquipamento;

  @ApiPropertyOptional({ example: '2024-01-15', description: 'Data de aquisicao' })
  @IsOptional()
  @IsDateString()
  dataAquisicao?: string;

  @ApiPropertyOptional({ example: '2027-01-15', description: 'Data de vencimento da garantia' })
  @IsOptional()
  @IsDateString()
  garantiaAte?: string;

  @ApiPropertyOptional({ example: '3500.00', description: 'Valor de aquisicao' })
  @IsOptional()
  valorAquisicao?: number;

  @ApiPropertyOptional({ description: 'Observacoes adicionais' })
  @IsOptional()
  @IsString()
  observacoes?: string | null;

  @ApiPropertyOptional({ description: 'ID do departamento onde esta alocado' })
  @IsOptional()
  @IsUUID()
  departamentoId?: string | null;
}
