import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
  IsBoolean,
  IsUUID,
  Equals,
} from 'class-validator';

export class RegisterDto {
  @IsNotEmpty({ message: 'O nome é obrigatório' })
  @IsString()
  @MinLength(5, { message: 'O nome deve ter no mínimo 5 caracteres' })
  nome: string;

  @IsNotEmpty({ message: 'O CPF é obrigatório' })
  @IsString()
  @Matches(/^\d{11}$/, { message: 'O CPF deve conter exatamente 11 dígitos numéricos' })
  cpf: string;

  @IsNotEmpty({ message: 'O e-mail é obrigatório' })
  @IsEmail({}, { message: 'E-mail em formato inválido' })
  email: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{10,11}$/, { message: 'O telefone deve conter apenas números (10 ou 11 dígitos)' })
  telefone?: string;

  @IsNotEmpty({ message: 'A secretaria/departamento é obrigatória' })
  @IsUUID('4', { message: 'ID de departamento inválido' })
  departamentoId: string;

  @IsOptional()
  @IsString()
  cargo?: string;
  
  @IsOptional()
  @IsString()
  matricula?: string;

  @IsNotEmpty({ message: 'A senha é obrigatória' })
  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
  @Matches(/(?=.*[a-z])/, { message: 'A senha deve conter ao menos uma letra minúscula' })
  @Matches(/(?=.*[A-Z])/, { message: 'A senha deve conter ao menos uma letra maiúscula' })
  @Matches(/(?=.*\d)/, { message: 'A senha deve conter ao menos um número' })
  @Matches(/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]+)/, { message: 'A senha deve conter ao menos um caractere especial' })
  senha: string;

  @IsNotEmpty({ message: 'A confirmação de senha é obrigatória' })
  @IsString()
  confirmarSenha: string;

  @IsBoolean({ message: 'Você deve declarar a veracidade das informações' })
  @Equals(true, { message: 'Você deve declarar que as informações são verdadeiras' })
  aceiteVeracidade: boolean;

  @IsBoolean({ message: 'Você deve aceitar a Política de Privacidade (LGPD)' })
  @Equals(true, { message: 'O aceite da LGPD é obrigatório' })
  aceiteLgpd: boolean;
}
