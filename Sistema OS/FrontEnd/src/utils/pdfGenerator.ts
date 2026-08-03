import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface RelatorioPDFParams {
  resumo?: {
    totalChamados: number;
    chamadosAbertos: number;
    chamadosEmAndamento: number;
    chamadosFinalizados: number;
    chamadosCancelados: number;
    taxaResolucao: number;
    totalEquipamentos?: number;
    equipamentosEmManutencao?: number;
  };
  priorityData?: Array<{ prioridade: string; total: number }>;
  deptData?: Array<{ nome: string; sigla?: string; _count?: { chamados: number } }>;
  slaFormatted?: string;
  chamadosList?: Array<{
    numero: string;
    titulo: string;
    status: string;
    prioridade: string;
    categoria?: string;
    solicitante?: { nome: string };
    tecnico?: { nome: string };
    departamento?: { nome: string; sigla?: string };
    dataAbertura: string;
    dataConclusao?: string;
  }>;
  usuarioNome?: string;
}

export function generateRelatorioPDF(params: RelatorioPDFParams) {
  const {
    resumo,
    priorityData = [],
    deptData = [],
    slaFormatted = "—",
    chamadosList = [],
    usuarioNome = "Administrador",
  } = params;

  // Orientação Paisagem (Landscape) para tabelas mais largas e excelente leitura
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();
  const dataEmissao = now.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // ─── 1. BANNER DO CABEÇALHO ───────────────────────────
  doc.setFillColor(15, 23, 42); // Slate-900 (#0f172a)
  doc.rect(0, 0, pageWidth, 28, "F");

  // Linha decorativa azul
  doc.setFillColor(2, 132, 199); // Sky-600 (#0284c7)
  doc.rect(0, 27, pageWidth, 1.5, "F");

  // Título e Subtítulo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text("PREFEITURA MUNICIPAL — SISTEMA DE OS-TI", 14, 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225); // Slate-300
  doc.text("RELATÓRIO GERENCIAL E ESTATÍSTICO DE ATENDIMENTO DE TI", 14, 20);

  // Metadata da Emissão (Canto direito)
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184); // Slate-400
  doc.text(`Emissão: ${dataEmissao}`, pageWidth - 14, 12, { align: "right" });
  doc.text(`Emitido por: ${usuarioNome}`, pageWidth - 14, 18, { align: "right" });
  doc.text(`Total de registros: ${chamadosList.length}`, pageWidth - 14, 24, { align: "right" });

  let currentY = 34;

  // ─── 2. CARDS DE INDICADORES (KPIs) ────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("RESUMO DE INDICADORES (KPIs)", 14, currentY);
  currentY += 4;

  const kpis = [
    {
      title: "TOTAL DE CHAMADOS",
      value: String(resumo?.totalChamados ?? chamadosList.length),
      color: [241, 245, 249], // Slate-100
      border: [203, 213, 225],
    },
    {
      title: "FINALIZADOS",
      value: `${resumo?.chamadosFinalizados ?? 0} (${resumo?.taxaResolucao ?? 0}%)`,
      color: [240, 253, 244], // Emerald-50
      border: [187, 247, 208],
    },
    {
      title: "EM ANDAMENTO / ABERTOS",
      value: String((resumo?.chamadosAbertos ?? 0) + (resumo?.chamadosEmAndamento ?? 0)),
      color: [239, 246, 255], // Blue-50
      border: [191, 219, 254],
    },
    {
      title: "SLA MÉDIO",
      value: slaFormatted,
      color: [254, 242, 242], // Rose-50
      border: [254, 202, 202],
    },
  ];

  const cardWidth = (pageWidth - 28 - 9) / 4; // 4 cards distribuídos
  const cardHeight = 16;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (cardWidth + 3);

    // Fundo do card
    doc.setFillColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.roundedRect(x, currentY, cardWidth, cardHeight, 2, 2, "F");

    // Borda do card
    doc.setDrawColor(kpi.border[0], kpi.border[1], kpi.border[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, currentY, cardWidth, cardHeight, 2, 2, "D");

    // Título do KPI
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text(kpi.title, x + 4, currentY + 5);

    // Valor do KPI
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42); // Slate-900
    doc.text(kpi.value, x + 4, currentY + 12);
  });

  currentY += cardHeight + 8;

  // ─── 3. RESUMO POR PRIORIDADE E DEPARTAMENTOS ──────────
  if (priorityData.length > 0 || deptData.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("DISTRIBUIÇÃO POR PRIORIDADE E DEPARTAMENTOS", 14, currentY);
    currentY += 4;

    const summaryHeaders = [["Prioridade", "Total de OS", "Departamentos Solicitantes", "OS por Setor"]];
    const maxRows = Math.max(priorityData.length, deptData.length, 1);
    const summaryBody = [];

    for (let i = 0; i < maxRows; i++) {
      const p = priorityData[i];
      const d = deptData[i];
      summaryBody.push([
        p ? formatPrioridade(p.prioridade) : "—",
        p ? String(p.total) : "—",
        d ? d.nome : "—",
        d ? String(d._count?.chamados ?? 0) : "—",
      ]);
    }

    autoTable(doc, {
      startY: currentY,
      head: summaryHeaders,
      body: summaryBody,
      theme: "grid",
      margin: { left: 14, right: 14 },
      headStyles: {
        fillColor: [30, 41, 59], // Slate-800
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [51, 65, 85],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 35, halign: "center" },
        2: { cellWidth: "auto" },
        3: { cellWidth: 35, halign: "center" },
      },
    });

    currentY = (doc as any).lastAutoTable.finalY + 8;
  }

  // ─── 4. TABELA DETALHADA DE CHAMADOS ───────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("LISTAGEM DETALHADA DAS ORDENS DE SERVIÇO", 14, currentY);
  currentY += 4;

  const tableHeaders = [
    [
      "Nº OS",
      "Título do Chamado",
      "Categoria",
      "Prioridade",
      "Status",
      "Solicitante",
      "Técnico",
      "Setor",
      "Abertura",
      "Conclusão",
    ],
  ];

  const tableBody = chamadosList.map((c) => [
    c.numero || "—",
    c.titulo || "—",
    c.categoria || "Geral",
    formatPrioridade(c.prioridade),
    formatStatus(c.status),
    c.solicitante?.nome || "—",
    c.tecnico?.nome || "Não atribuído",
    c.departamento?.sigla || c.departamento?.nome || "—",
    c.dataAbertura ? new Date(c.dataAbertura).toLocaleDateString("pt-BR") : "—",
    c.dataConclusao ? new Date(c.dataConclusao).toLocaleDateString("pt-BR") : "—",
  ]);

  autoTable(doc, {
    startY: currentY,
    head: tableHeaders,
    body: tableBody,
    theme: "striped",
    margin: { left: 14, right: 14, bottom: 18 },
    headStyles: {
      fillColor: [15, 23, 42], // Slate-900
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "left",
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 22, fontStyle: "bold" },
      1: { cellWidth: "auto" },
      2: { cellWidth: 24 },
      3: { cellWidth: 20 },
      4: { cellWidth: 26 },
      5: { cellWidth: 32 },
      6: { cellWidth: 32 },
      7: { cellWidth: 24 },
      8: { cellWidth: 20, halign: "center" },
      9: { cellWidth: 20, halign: "center" },
    },

    didParseCell: (data) => {
      // Destaque visual nos status e prioridades
      if (data.section === "body") {
        if (data.column.index === 3) {
          // Prioridade
          const val = String(data.cell.raw);
          if (val === "Urgente") data.cell.styles.textColor = [225, 29, 72]; // Red
          else if (val === "Alta") data.cell.styles.textColor = [234, 88, 12]; // Orange
        }
        if (data.column.index === 4) {
          // Status
          const val = String(data.cell.raw);
          if (val === "Finalizado") data.cell.styles.textColor = [22, 101, 52]; // Green
          else if (val === "Em Andamento") data.cell.styles.textColor = [30, 58, 138]; // Blue
          else if (val === "Aberto") data.cell.styles.textColor = [161, 98, 7]; // Yellow
        }
      }
    },
  });

  // ─── 5. RODAPÉ E PAGINAÇÃO AUTOMÁTICA ──────────────────
  const totalPages = (doc as any).internal.getNumberOfPages();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Linha do rodapé
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);

    doc.text(
      "Sistema de Gestão de Ordens de Serviço (OS-TI) — Documento Gerencial Autêntico",
      14,
      pageHeight - 6
    );

    doc.text(`Página ${i} de ${totalPages}`, pageWidth - 14, pageHeight - 6, {
      align: "right",
    });
  }

  // Baixa o arquivo PDF com nome formatado por data
  const dataFormatadaArquivo = now.toISOString().split("T")[0];
  doc.save(`relatorio-gerencial-os-${dataFormatadaArquivo}.pdf`);
}

// ─── GERADOR DE FICHA INDIVIDUAL DE OS ───────────────────
export function generateFichaOSPDF(chamado: any, usuarioNome = "Administrador") {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();

  // Banner Superior
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setFillColor(2, 132, 199);
  doc.rect(0, 27, pageWidth, 1.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text("PREFEITURA MUNICIPAL — DEPARTAMENTO DE TI", 14, 12);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(203, 213, 225);
  doc.text("ORDEEM DE SERVIÇO / TERMO DE ATENDIMENTO TÉCNICO", 14, 20);

  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`OS Nº ${chamado.numero || "—"}`, pageWidth - 14, 16, { align: "right" });

  let y = 36;

  // Bloco de Dados do Chamado
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, pageWidth - 28, 48, 2, 2, "F");
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, pageWidth - 28, 48, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Título: ${chamado.titulo || "—"}`, 18, y + 8);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Status: ${formatStatus(chamado.status)}`, 18, y + 16);
  doc.text(`Prioridade: ${formatPrioridade(chamado.prioridade)}`, 90, y + 16);
  doc.text(`Categoria: ${chamado.categoria || "Geral"}`, 150, y + 16);

  doc.text(`Solicitante: ${chamado.solicitante?.nome || "—"}`, 18, y + 24);
  doc.text(`Departamento: ${chamado.departamento?.nome || "—"}`, 90, y + 24);
  doc.text(`Técnico Responsável: ${chamado.tecnico?.nome || "Não atribuído"}`, 18, y + 32);

  doc.text(
    `Data Abertura: ${
      chamado.dataAbertura ? new Date(chamado.dataAbertura).toLocaleDateString("pt-BR") : "—"
    }`,
    18,
    y + 40
  );
  doc.text(
    `Data Conclusão: ${
      chamado.dataConclusao ? new Date(chamado.dataConclusao).toLocaleDateString("pt-BR") : "Em aberto"
    }`,
    90,
    y + 40
  );

  y += 56;

  // Descrição do Problema
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("1. DESCRIÇÃO DA SOLICITAÇÃO", 14, y);
  y += 4;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const splitDesc = doc.splitTextToSize(chamado.descricao || "Sem descrição informada.", pageWidth - 32);
  doc.text(splitDesc, 16, y + 4);

  y += Math.max(splitDesc.length * 4.5 + 8, 20);

  // Solução Técnica / Parecer
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("2. SOLUÇÃO TÉCNICA E PARECER", 14, y);
  y += 4;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const splitSolucao = doc.splitTextToSize(
    chamado.solucao || "Atendimento em andamento. Aguardando laudo final do técnico.",
    pageWidth - 32
  );
  doc.text(splitSolucao, 16, y + 4);

  y += Math.max(splitSolucao.length * 4.5 + 16, 25);

  // Equipamento Vinculado (se houver)
  if (chamado.equipamento) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text("3. EQUIPAMENTO ASSOCIADO", 14, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      `Patrimônio: ${chamado.equipamento.patrimonio || "—"} | Tipo: ${chamado.equipamento.tipo} | Marca/Modelo: ${chamado.equipamento.marca} ${chamado.equipamento.modelo}`,
      16,
      y
    );
    y += 18;
  }

  // Campo para Assinaturas
  const sigY = Math.max(y + 20, pageHeight - 50);

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.4);

  // Assinatura Solicitante
  doc.line(20, sigY, 95, sigY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text("Assinatura do Solicitante", 57.5, sigY + 5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(chamado.solicitante?.nome || "Solicitante", 57.5, sigY + 9, { align: "center" });

  // Assinatura Técnico
  doc.line(115, sigY, 190, sigY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Assinatura do Técnico Responsável", 152.5, sigY + 5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(chamado.tecnico?.nome || "Técnico de TI", 152.5, sigY + 9, { align: "center" });

  // Rodapé
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Impresso em ${now.toLocaleDateString("pt-BR")} às ${now.toLocaleTimeString("pt-BR")} por ${usuarioNome}`,
    14,
    pageHeight - 8
  );

  doc.save(`OS_${chamado.numero || "ficha"}.pdf`);
}

// Helpers de formatação
function formatPrioridade(p?: string) {
  if (!p) return "Média";
  switch (p.toUpperCase()) {
    case "URGENTE":
      return "Urgente";
    case "ALTA":
      return "Alta";
    case "MEDIA":
      return "Média";
    case "BAIXA":
      return "Baixa";
    default:
      return p;
  }
}

function formatStatus(s?: string) {
  if (!s) return "Aberto";
  switch (s.toUpperCase()) {
    case "FINALIZADO":
      return "Finalizado";
    case "EM_ANDAMENTO":
      return "Em Andamento";
    case "ABERTO":
      return "Aberto";
    case "CANCELADO":
      return "Cancelado";
    case "AGUARDANDO_PECA":
      return "Aguardando Peça";
    default:
      return s;
  }
}
