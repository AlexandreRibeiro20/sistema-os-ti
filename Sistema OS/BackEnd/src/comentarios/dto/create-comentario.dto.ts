import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateComentarioDto {
  @ApiProperty({ description: 'Conteúdo do comentário' })
  @IsString()
  @IsNotEmpty({ message: 'Mensagem é obrigatória' })
  mensagem: string;

  @ApiPropertyOptional({
    description: 'Comentário interno (visível apenas para técnicos)',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  interno?: boolean = false;
}
