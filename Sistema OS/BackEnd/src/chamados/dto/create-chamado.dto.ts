import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export enum Prioridade {
  BAIXA = 'BAIXA',
  MEDIA = 'MEDIA',
  ALTA = 'ALTA',
  URGENTE = 'URGENTE',
}

export enum Categoria {
  HARDWARE = 'HARDWARE',
  SOFTWARE = 'SOFTWARE',
  REDE = 'REDE',
  IMPRESSORA = 'IMPRESSORA',
  EMAIL = 'EMAIL',
  ACESSO_SISTEMA = 'ACESSO_SISTEMA',
  INSTALACAO = 'INSTALACAO',
  MANUTENCAO_PREVENTIVA = 'MANUTENCAO_PREVENTIVA',
  SEGURANCA = 'SEGURANCA',
  OUTRO = 'OUTRO',
}

export class CreateChamadoDto {
  @ApiProperty({ example: 'Computador não liga', description: 'Título resumido do problema' })
  @IsString()
  @IsNotEmpty({ message: 'Título é obrigatório' })
  titulo: string;

  @ApiProperty({
    example: 'O computador do setor de RH não está ligando ao pressionar o botão de energia...',
    description: 'Descrição detalhada do problema',
  })
  @IsString()
  @IsNotEmpty({ message: 'Descrição é obrigatória' })
  descricao: string;

  @ApiProperty({
    enum: Prioridade,
    example: Prioridade.MEDIA,
    description: 'Prioridade do chamado',
  })
  @IsEnum(Prioridade, { message: 'Prioridade inválida' })
  prioridade: Prioridade;

  @ApiProperty({
    enum: Categoria,
    example: Categoria.HARDWARE,
    description: 'Categoria do problema',
  })
  @IsEnum(Categoria, { message: 'Categoria inválida' })
  categoria: Categoria;

  @ApiPropertyOptional({ description: 'ID do equipamento relacionado' })
  @IsOptional()
  @IsUUID()
  equipamentoId?: string;

  @ApiPropertyOptional({ description: 'ID do departamento do solicitante' })
  @IsOptional()
  @IsUUID()
  departamentoId?: string;

  @ApiPropertyOptional({ example: '2026-05-15', description: 'Data limite para resolução' })
  @IsOptional()
  @IsDateString()
  dataPrazo?: string;

  @ApiPropertyOptional({ description: 'Anexos a vincular ao chamado' })
  @IsOptional()
  anexos?: Array<{
    url: string;
    filename: string;
    nomeOriginal?: string;
    mimeType?: string;
    tamanho?: number;
  }>;
}
