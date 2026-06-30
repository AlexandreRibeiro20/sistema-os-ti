import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export enum StatusChamado {
  ABERTO = 'ABERTO',
  EM_ANDAMENTO = 'EM_ANDAMENTO',
  AGUARDANDO_PECA = 'AGUARDANDO_PECA',
  AGUARDANDO_USUARIO = 'AGUARDANDO_USUARIO',
  FINALIZADO = 'FINALIZADO',
  CANCELADO = 'CANCELADO',
}

export class UpdateChamadoDto {
  @ApiPropertyOptional({ description: 'Título do chamado' })
  @IsOptional()
  @IsString()
  titulo?: string;

  @ApiPropertyOptional({ description: 'Descrição detalhada' })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiPropertyOptional({ enum: ['BAIXA', 'MEDIA', 'ALTA', 'URGENTE'] })
  @IsOptional()
  @IsString()
  prioridade?: string;

  @ApiPropertyOptional({ enum: StatusChamado })
  @IsOptional()
  @IsEnum(StatusChamado)
  status?: StatusChamado;

  @ApiPropertyOptional({ description: 'ID do técnico responsável' })
  @IsOptional()
  @IsUUID()
  tecnicoId?: string;

  @ApiPropertyOptional({ description: 'ID do equipamento' })
  @IsOptional()
  @IsUUID()
  equipamentoId?: string;

  @ApiPropertyOptional({ description: 'ID do departamento' })
  @IsOptional()
  @IsUUID()
  departamentoId?: string;

  @ApiPropertyOptional({ description: 'Solução aplicada (ao fechar)' })
  @IsOptional()
  @IsString()
  solucao?: string;

  @ApiPropertyOptional({ description: 'Data prazo' })
  @IsOptional()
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
