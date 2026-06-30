import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { usersService } from "../services/users.service";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  User,
  Mail,
  Phone,
  Building,
  Shield,
  Lock,
  Save,
  Upload,
  Loader2,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
  Users,
  Edit,
  Plus,
  Trash,
  Key,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/configuracoes")({
  head: () => ({ meta: [{ title: "Configurações · Sistema de OS" }] }),
  component: Configuracoes,
});

function Configuracoes() {
  const { user: authUser } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States para Formulário de Perfil
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");

  const isAdmin = authUser?.role?.slug === "administrador";

  // States para Gerenciamento de Usuários
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [usersPage, setUsersPage] = useState(1);

  // States para Modais Administrativos
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);

  // Form de Criação de Usuário
  const [newNome, setNewNome] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newSenha, setNewSenha] = useState("");
  const [newCargo, setNewCargo] = useState("");
  const [newMatricula, setNewMatricula] = useState("");
  const [newTelefone, setNewTelefone] = useState("");
  const [newRoleId, setNewRoleId] = useState("");
  const [newDeptId, setNewDeptId] = useState("");

  // Form de Edição de Usuário
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [editNome, setEditNome] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editCargo, setEditCargo] = useState("");
  const [editMatricula, setEditMatricula] = useState("");
  const [editTelefone, setEditTelefone] = useState("");
  const [editRoleId, setEditRoleId] = useState("");
  const [editDeptId, setEditDeptId] = useState("");

  // Form de Redefinição de Senha
  const [selectedUserForPass, setSelectedUserForPass] = useState<any>(null);
  const [resetNovaSenha, setResetNovaSenha] = useState("");
  const [resetConfirmarSenha, setResetConfirmarSenha] = useState("");

  // Queries administrativas
  const {
    data: usersData,
    refetch: refetchUsers,
    isLoading: isLoadingUsers,
  } = useQuery({
    queryKey: ["adminUsers", userSearch, userRoleFilter, usersPage],
    queryFn: () =>
      usersService.getAllUsers({
        search: userSearch || undefined,
        roleId: userRoleFilter === "all" ? undefined : userRoleFilter,
        page: usersPage,
        limit: 10,
      }),
    enabled: isAdmin,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ["adminRoles"],
    queryFn: () => usersService.getRoles(),
    enabled: isAdmin,
  });

  const { data: deptsResponse } = useQuery({
    queryKey: ["adminDepts"],
    queryFn: () => usersService.getDepartamentos(),
    enabled: isAdmin,
  });
  const departments = (deptsResponse as any)?.data ?? deptsResponse ?? [];

  // Mutations administrativas
  const createUserMutation = useMutation({
    mutationFn: (data: any) => usersService.createUser(data),
    onSuccess: () => {
      toast.success("Usuário criado com sucesso!");
      setIsCreateUserOpen(false);
      setUserSearch("");
      setUserRoleFilter("all");
      setUsersPage(1);
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      queryClient.invalidateQueries({ queryKey: ["tecnicos"] });
      // Limpa os campos
      setNewNome("");
      setNewEmail("");
      setNewSenha("");
      setNewCargo("");
      setNewMatricula("");
      setNewTelefone("");
      setNewRoleId("");
      setNewDeptId("");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao criar usuário.";
      if (Array.isArray(msg)) {
        msg.forEach((m: string) => toast.error(m));
      } else {
        toast.error(msg);
      }
    },
  });

  const editUserMutation = useMutation({
    mutationFn: (data: { id: string; payload: any }) => usersService.update(data.id, data.payload),
    onSuccess: () => {
      toast.success("Usuário atualizado com sucesso!");
      setIsEditUserOpen(false);
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      queryClient.invalidateQueries({ queryKey: ["tecnicos"] });
      // Atualiza dados locais se o admin editou a si mesmo
      if (selectedUser?.id === authUser?.id) {
        queryClient.invalidateQueries({ queryKey: ["profile", authUser?.id] });
      }
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao atualizar usuário.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (id: string) => usersService.toggleActive(id),
    onSuccess: (data) => {
      toast.success(data.message || "Status do usuário atualizado!");
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      queryClient.invalidateQueries({ queryKey: ["tecnicos"] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao alterar status do usuário.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => usersService.deleteUser(id),
    onSuccess: (data) => {
      toast.success(data.message || "Usuário removido com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      queryClient.invalidateQueries({ queryKey: ["tecnicos"] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao remover usuário.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (data: { id: string; novaSenha: string }) =>
      usersService.resetPassword(data.id, { novaSenha: data.novaSenha }),
    onSuccess: () => {
      toast.success("Senha redefinida com sucesso!");
      setIsResetPasswordOpen(false);
      setResetNovaSenha("");
      setResetConfirmarSenha("");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao redefinir senha.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  // States para Alteração de Senha
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [showPassword, setShowPassword] = useState({
    atual: false,
    nova: false,
    confirmar: false,
  });

  // Query do TanStack Query para carregar dados completos do usuário
  const {
    data: user,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["profile", authUser?.id],
    queryFn: () => usersService.getUserById(authUser!.id),
    enabled: !!authUser?.id,
    retry: 1,
  });

  // Sincroniza campos do formulário ao carregar o usuário
  useEffect(() => {
    if (user) {
      setNome(user.nome);
      setTelefone(user.telefone || "");
    }
  }, [user]);

  // Mutação para atualizar o perfil
  const updateProfileMutation = useMutation({
    mutationFn: (data: { nome: string; telefone: string }) => usersService.update(user!.id, data),
    onSuccess: (updatedUser) => {
      // Atualiza o cache do QueryClient
      queryClient.setQueryData(["profile", authUser?.id], updatedUser);
      // Atualiza localStorage para refletir no AuthContext
      const storedUser = localStorage.getItem("@OS-TI:user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        localStorage.setItem("@OS-TI:user", JSON.stringify({ ...parsed, nome: updatedUser.nome }));
      }
      toast.success("Perfil atualizado com sucesso!");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao atualizar perfil.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  // Mutação para alterar a senha
  const changePasswordMutation = useMutation({
    mutationFn: (data: { senhaAtual: string; novaSenha: string }) =>
      usersService.changePassword(user!.id, data),
    onSuccess: () => {
      toast.success("Senha alterada com sucesso!");
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmarSenha("");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao alterar a senha.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  // Mutação para fazer upload de avatar
  const uploadAvatarMutation = useMutation({
    mutationFn: (file: File) => usersService.updateAvatar(user!.id, file),
    onSuccess: (avatarData) => {
      // Atualiza cache
      if (user) {
        queryClient.setQueryData(["profile", authUser?.id], {
          ...user,
          avatar: avatarData.avatar,
        });
      }
      // Atualiza localStorage
      const storedUser = localStorage.getItem("@OS-TI:user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        localStorage.setItem(
          "@OS-TI:user",
          JSON.stringify({ ...parsed, avatar: avatarData.avatar }),
        );
      }
      toast.success("Foto de perfil atualizada!");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao enviar avatar.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast.error("O nome completo é obrigatório.");
      return;
    }
    updateProfileMutation.mutate({ nome, telefone });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senhaAtual) {
      toast.error("Insira sua senha atual.");
      return;
    }
    if (novaSenha.length < 8) {
      toast.error("A nova senha deve ter no mínimo 8 caracteres.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      toast.error("As novas senhas não coincidem.");
      return;
    }
    changePasswordMutation.mutate({ senhaAtual, novaSenha });
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("A imagem deve ter no máximo 2MB.");
        return;
      }
      uploadAvatarMutation.mutate(file);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex gap-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <Card className="max-w-md mx-auto mt-10 p-6 flex flex-col items-center justify-center text-center bg-destructive/5 border-destructive/20">
        <AlertCircle className="h-10 w-10 text-destructive mb-3" />
        <h3 className="font-semibold text-lg text-destructive">Falha ao carregar perfil</h3>
        <p className="text-sm text-muted-foreground mt-1 mb-4">
          {error instanceof Error
            ? error.message
            : "Não foi possível carregar as informações da sua conta."}
        </p>
        <Button onClick={() => refetch()} variant="outline">
          Tentar Novamente
        </Button>
      </Card>
    );
  }

  const baseUrl = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "";
  const avatarUrl = user.avatar
    ? user.avatar.startsWith("http")
      ? user.avatar
      : `${baseUrl}/uploads/avatars/${user.avatar}`
    : "";

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground">Preferências do sistema e dados de perfil</p>
      </div>

      <Tabs defaultValue="perfil" className="space-y-4">
        <TabsList>
          <TabsTrigger value="perfil" className="flex items-center gap-1.5">
            <User className="h-4 w-4" /> Perfil
          </TabsTrigger>
          <TabsTrigger value="senha" className="flex items-center gap-1.5">
            <Lock className="h-4 w-4" /> Senha
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="usuarios" className="flex items-center gap-1.5">
              <Users className="h-4 w-4" /> Usuários
            </TabsTrigger>
          )}
        </TabsList>

        {/* Aba de Perfil */}
        <TabsContent value="perfil">
          <Card className="p-6">
            <form onSubmit={handleSaveProfile} className="space-y-6">
              {/* Seção do Avatar */}
              <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b">
                <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
                  <Avatar className="h-20 w-20 border-2 border-border shadow-sm group-hover:opacity-85 transition-opacity">
                    <AvatarImage src={avatarUrl} alt={user.nome} />
                    <AvatarFallback className="gradient-primary text-primary-foreground text-2xl font-bold">
                      {user.nome
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    {uploadAvatarMutation.isPending ? (
                      <Loader2 className="h-6 w-6 text-white animate-spin" />
                    ) : (
                      <Upload className="h-6 w-6 text-white" />
                    )}
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={uploadAvatarMutation.isPending}
                  />
                </div>
                <div className="text-center sm:text-left space-y-1">
                  <h3 className="font-semibold text-lg">{user.nome}</h3>
                  <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2">
                    <Badge
                      variant="outline"
                      className="text-xs uppercase tracking-wider font-semibold"
                    >
                      {user.role?.name || "Técnico"}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="bg-success/10 text-success border-success/20 text-xs"
                    >
                      Status: Ativo
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Clique na foto de perfil para atualizar (máx. 2MB)
                  </p>
                </div>
              </div>

              {/* Informações Funcionais / Metadados */}
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 bg-muted/40 p-4 rounded-xl text-sm border">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground uppercase font-semibold">
                      E-mail
                    </p>
                    <p className="font-medium truncate" title={user.email}>
                      {user.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase font-semibold">
                      Secretaria/Setor
                    </p>
                    <p className="font-medium">{user.departamento?.nome || "Não alocado"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase font-semibold">
                      Matrícula
                    </p>
                    <p className="font-medium">{user.matricula || "Não fornecida"}</p>
                  </div>
                </div>
              </div>

              {/* Formulário de Campos Editáveis */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="nome">Nome Completo</Label>
                  <Input
                    id="nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input
                    id="telefone"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(00) 00000-0000"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Cargo / Função</Label>
                  <Input value={user.cargo || "Técnico de Suporte"} disabled className="bg-muted" />
                  <p className="text-[11px] text-muted-foreground">
                    O cargo é de controle do RH e não pode ser editado.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <Button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="gradient-primary text-primary-foreground hover-lift"
                >
                  {updateProfileMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" /> Salvar Alterações
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        {/* Aba de Senha */}
        <TabsContent value="senha">
          <Card className="p-6">
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
              <div className="flex items-center gap-2 pb-3 border-b mb-2">
                <KeyRound className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-semibold">Alterar Senha do Sistema</h3>
                  <p className="text-xs text-muted-foreground">
                    A senha deve ter no mínimo 8 caracteres com maiúsculas, números e caracteres
                    especiais
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 relative">
                <Label htmlFor="senhaAtual">Senha Atual</Label>
                <div className="relative">
                  <Input
                    id="senhaAtual"
                    type={showPassword.atual ? "text" : "password"}
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => ({ ...prev, atual: !prev.atual }))}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword.atual ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 relative">
                <Label htmlFor="novaSenha">Nova Senha</Label>
                <div className="relative">
                  <Input
                    id="novaSenha"
                    type={showPassword.nova ? "text" : "password"}
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => ({ ...prev, nova: !prev.nova }))}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword.nova ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 relative">
                <Label htmlFor="confirmarSenha">Confirmar Nova Senha</Label>
                <div className="relative">
                  <Input
                    id="confirmarSenha"
                    type={showPassword.confirmar ? "text" : "password"}
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((prev) => ({ ...prev, confirmar: !prev.confirmar }))
                    }
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword.confirmar ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                  className="gradient-primary text-primary-foreground hover-lift"
                >
                  {changePasswordMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Alterando...
                    </>
                  ) : (
                    "Redefinir Senha"
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="usuarios">
            <Card className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-lg font-semibold animate-fade-in">
                    Gerenciamento de Usuários
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Cadastre, edite e configure as contas do sistema
                  </p>
                </div>
                <Button
                  onClick={() => setIsCreateUserOpen(true)}
                  className="gradient-primary text-primary-foreground hover-lift flex items-center gap-1.5 self-start md:self-auto"
                >
                  <Plus className="h-4 w-4" /> Novo Usuário
                </Button>
              </div>

              {/* Filtros */}
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                  <Input
                    placeholder="Buscar por nome, e-mail, matrícula..."
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUsersPage(1);
                    }}
                    className="pl-9"
                  />
                  <div className="absolute left-3 top-3 text-muted-foreground">
                    <User className="h-4 w-4" />
                  </div>
                </div>
                <div className="w-[180px]">
                  <Select
                    value={userRoleFilter}
                    onValueChange={(val) => {
                      setUserRoleFilter(val);
                      setUsersPage(1);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Filtrar por Perfil" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Perfis</SelectItem>
                      {roles.map((r: any) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Tabela de Usuários */}
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted text-muted-foreground text-xs uppercase tracking-wider border-b">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Nome</th>
                      <th className="px-4 py-3 font-semibold">E-mail</th>
                      <th className="px-4 py-3 font-semibold">Perfil / Cargo</th>
                      <th className="px-4 py-3 font-semibold">Secretaria/Setor</th>
                      <th className="px-4 py-3 font-semibold text-center">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {isLoadingUsers ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center">
                          <Loader2 className="h-8 w-8 text-primary animate-spin mx-auto" />
                          <p className="text-sm text-muted-foreground mt-2">
                            Carregando usuários...
                          </p>
                        </td>
                      </tr>
                    ) : !usersData?.data || usersData.data.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                          Nenhum usuário encontrado.
                        </td>
                      </tr>
                    ) : (
                      usersData.data.map((u: any) => (
                        <tr key={u.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 font-medium">{u.nome}</td>
                          <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-semibold text-xs text-primary uppercase">
                                {u.role?.name || "Técnico"}
                              </span>
                              {u.cargo && (
                                <span className="text-xs text-muted-foreground">{u.cargo}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {u.departamento?.nome || (
                              <span className="italic text-xs">Não alocado</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge
                              variant={u.isActive ? "secondary" : "outline"}
                              className={
                                u.isActive
                                  ? "bg-success/10 text-success border-success/20"
                                  : "bg-destructive/10 text-destructive border-destructive/20"
                              }
                            >
                              {u.isActive ? "Ativo" : "Inativo"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(u);
                                setEditNome(u.nome);
                                setEditEmail(u.email);
                                setEditCargo(u.cargo || "");
                                setEditMatricula(u.matricula || "");
                                setEditTelefone(u.telefone || "");
                                setEditRoleId(u.role?.id || "");
                                setEditDeptId(u.departamento?.id || "");
                                setIsEditUserOpen(true);
                              }}
                              className="h-8 w-8 p-0"
                              title="Editar Perfil"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedUserForPass(u);
                                setResetNovaSenha("");
                                setResetConfirmarSenha("");
                                setIsResetPasswordOpen(true);
                              }}
                              className="h-8 w-8 p-0"
                              title="Redefinir Senha"
                            >
                              <Key className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleActiveMutation.mutate(u.id)}
                              disabled={u.id === authUser?.id}
                              className={`h-8 w-8 p-0 ${u.isActive ? "hover:text-destructive hover:bg-destructive/10" : "hover:text-success hover:bg-success/10"}`}
                              title={u.isActive ? "Desativar Conta" : "Ativar Conta"}
                            >
                              {u.isActive ? (
                                <X className="h-4 w-4" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (
                                  confirm(`Tem certeza de que deseja remover o usuário ${u.nome}?`)
                                ) {
                                  deleteUserMutation.mutate(u.id);
                                }
                              }}
                              disabled={u.id === authUser?.id}
                              className="h-8 w-8 p-0 hover:text-destructive hover:bg-destructive/10"
                              title="Remover Conta"
                            >
                              <Trash className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Paginação */}
              {usersData?.meta && usersData.meta.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs text-muted-foreground">
                    Página {usersData.meta.page} de {usersData.meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setUsersPage((prev) => Math.max(prev - 1, 1))}
                      disabled={usersPage === 1}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setUsersPage((prev) => Math.min(prev + 1, usersData.meta.totalPages))
                      }
                      disabled={usersPage === usersData.meta.totalPages}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Modal Criar Usuário */}
      <Dialog open={isCreateUserOpen} onOpenChange={setIsCreateUserOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Novo Usuário</DialogTitle>
            <DialogDescription>Cadastre um novo servidor ou técnico no sistema.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newNome || !newEmail || !newSenha || !newRoleId) {
                toast.error("Preencha todos os campos obrigatórios.");
                return;
              }
              if (newSenha.length < 8) {
                toast.error("A senha deve ter no mínimo 8 caracteres.");
                return;
              }
              if (!/(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])/.test(newSenha)) {
                toast.error(
                  "A senha deve conter ao menos 1 letra maiúscula, 1 número e 1 caractere especial (!@#$%^&*).",
                );
                return;
              }
              createUserMutation.mutate({
                nome: newNome,
                email: newEmail,
                senha: newSenha,
                cargo: newCargo || undefined,
                matricula: newMatricula || undefined,
                telefone: newTelefone || undefined,
                roleId: newRoleId,
                departamentoId: newDeptId || undefined,
              });
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="new-nome" className="text-right">
                  Nome*
                </Label>
                <Input
                  id="new-nome"
                  value={newNome}
                  onChange={(e) => setNewNome(e.target.value)}
                  className="col-span-3"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="new-email" className="text-right">
                  E-mail*
                </Label>
                <Input
                  id="new-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="col-span-3"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="new-senha" className="text-right mt-2">
                  Senha*
                </Label>
                <div className="col-span-3 space-y-1">
                  <Input
                    id="new-senha"
                    type="password"
                    value={newSenha}
                    onChange={(e) => setNewSenha(e.target.value)}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Mín. 8 caracteres, 1 maiúscula, 1 número e 1 especial (!@#$%)
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="new-role" className="text-right">
                  Perfil*
                </Label>
                <div className="col-span-3">
                  <Select value={newRoleId} onValueChange={setNewRoleId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um Perfil" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((r: any) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="new-dept" className="text-right">
                  Setor
                </Label>
                <div className="col-span-3">
                  <Select value={newDeptId} onValueChange={setNewDeptId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um Setor (Opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d: any) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.nome} ({d.sigla})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="new-cargo" className="text-right">
                  Cargo
                </Label>
                <Input
                  id="new-cargo"
                  value={newCargo}
                  onChange={(e) => setNewCargo(e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="new-matricula" className="text-right">
                  Matrícula
                </Label>
                <Input
                  id="new-matricula"
                  value={newMatricula}
                  onChange={(e) => setNewMatricula(e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="new-telefone" className="text-right">
                  Telefone
                </Label>
                <Input
                  id="new-telefone"
                  value={newTelefone}
                  onChange={(e) => setNewTelefone(e.target.value)}
                  className="col-span-3"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateUserOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createUserMutation.isPending}
                className="gradient-primary text-primary-foreground"
              >
                {createUserMutation.isPending ? "Criando..." : "Salvar Usuário"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Editar Usuário */}
      <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription>
              Altere as informações de cadastro e perfil de acesso do usuário.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editNome || !editEmail || !editRoleId) {
                toast.error("Nome, E-mail e Perfil são obrigatórios.");
                return;
              }
              editUserMutation.mutate({
                id: selectedUser.id,
                payload: {
                  nome: editNome,
                  email: editEmail,
                  cargo: editCargo || null,
                  matricula: editMatricula || null,
                  telefone: editTelefone || null,
                  roleId: editRoleId,
                  departamentoId: editDeptId || null,
                },
              });
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-nome" className="text-right">
                  Nome*
                </Label>
                <Input
                  id="edit-nome"
                  value={editNome}
                  onChange={(e) => setEditNome(e.target.value)}
                  className="col-span-3"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-email" className="text-right">
                  E-mail*
                </Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="col-span-3"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-role" className="text-right">
                  Perfil*
                </Label>
                <div className="col-span-3">
                  <Select value={editRoleId} onValueChange={setEditRoleId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um Perfil" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((r: any) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-dept" className="text-right">
                  Setor
                </Label>
                <div className="col-span-3">
                  <Select value={editDeptId} onValueChange={setEditDeptId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sem Setor / Não alocado" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d: any) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.nome} ({d.sigla})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-cargo" className="text-right">
                  Cargo
                </Label>
                <Input
                  id="edit-cargo"
                  value={editCargo}
                  onChange={(e) => setEditCargo(e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-matricula" className="text-right">
                  Matrícula
                </Label>
                <Input
                  id="edit-matricula"
                  value={editMatricula}
                  onChange={(e) => setEditMatricula(e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-telefone" className="text-right">
                  Telefone
                </Label>
                <Input
                  id="edit-telefone"
                  value={editTelefone}
                  onChange={(e) => setEditTelefone(e.target.value)}
                  className="col-span-3"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditUserOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={editUserMutation.isPending}
                className="gradient-primary text-primary-foreground"
              >
                {editUserMutation.isPending ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Redefinir Senha do Usuário */}
      <Dialog open={isResetPasswordOpen} onOpenChange={setIsResetPasswordOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Redefinir Senha</DialogTitle>
            <DialogDescription>
              Defina uma nova senha para o usuário <strong>{selectedUserForPass?.nome}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (resetNovaSenha.length < 8) {
                toast.error("A nova senha deve ter no mínimo 8 caracteres.");
                return;
              }
              if (resetNovaSenha !== resetConfirmarSenha) {
                toast.error("As senhas não coincidem.");
                return;
              }
              resetPasswordMutation.mutate({
                id: selectedUserForPass.id,
                novaSenha: resetNovaSenha,
              });
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="reset-nova-senha">Nova Senha</Label>
              <Input
                id="reset-nova-senha"
                type="password"
                value={resetNovaSenha}
                onChange={(e) => setResetNovaSenha(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reset-confirmar-senha">Confirmar Nova Senha</Label>
              <Input
                id="reset-confirmar-senha"
                type="password"
                value={resetConfirmarSenha}
                onChange={(e) => setResetConfirmarSenha(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsResetPasswordOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={resetPasswordMutation.isPending}
                className="gradient-primary text-primary-foreground"
              >
                {resetPasswordMutation.isPending ? "Alterando..." : "Alterar Senha"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
