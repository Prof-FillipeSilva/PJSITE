document.addEventListener("DOMContentLoaded", () => {
  // 🔗 Coloque aqui o link do seu Web App publicado no Google Apps Script
  const PLANILHA_URL = "https://script.google.com/macros/s/AKfycbx7m8v-lNWzseJi4R9kz1ASkJU7bZVHR4L5XRFc0iR7MmKzX5U2TFT-di0Ap-bHpllgeg/exec";

  const CURSOS = [
    "Futsal masculino",
    "Queimada",
    "Autocuidado",
    "Ping-pong",
    "Estudantes de atitude/ acolhimento/ patrimônio",
    "Manga ( desenho)",
    "Escrita e Histórias",
    "Leitura",
    "Cinema",
    "Vôlei / Futevôlei",
    "Mundo Teatral"
  ];

  const CAPACIDADES = {
    "Estudantes de atitude/ acolhimento/ patrimônio": 120,
    "default": 31
  };

  const turmaPorSerie = {
    "8º ano": ["A", "B"],
    "9º ano": ["A", "B", "C"],
    "1ª série": ["A", "B", "C"],
    "2ª série": ["A", "B"],
    "3ª série": ["A", "B"]
  };

  const serieSelect = document.getElementById("serie");
  const turmaSelect = document.getElementById("turma");
  const turmaLabel = document.getElementById("turma-label");
  const cursoSelect = document.getElementById("curso");
  const mensagem = document.getElementById("mensagem");
  const formulario = document.getElementById("formulario");
  const formContainer = document.getElementById("form-container");
  const confirmContainer = document.getElementById("confirm-container");
  const confirmText = document.getElementById("confirm-text");
  const btnSubmit = document.getElementById("btn-submit");

  (function handleConfirmViewFromURL() {
    const params = new URLSearchParams(window.location.search);
    const isConfirm = params.get("confirm") === "1";
    const curso = params.get("curso");
    if (isConfirm && curso) {
      formContainer.style.display = "none";
      confirmContainer.style.display = "block";
      confirmText.textContent = `Sua inscrição foi realizada com sucesso! Você está alocado no Clube: “${curso}”.`;
    }
  })();

  serieSelect.addEventListener("change", () => {
    const serie = serieSelect.value;
    turmaSelect.innerHTML = "";

    if (serie && turmaPorSerie[serie]) {
      turmaSelect.style.display = "block";
      turmaLabel.style.display = "block";
      turmaSelect.required = true;

      turmaSelect.innerHTML = `<option value="">Selecione a turma</option>`;
      turmaPorSerie[serie].forEach(turma => {
        const opt = document.createElement("option");
        opt.value = turma;
        opt.textContent = turma;
        turmaSelect.appendChild(opt);
      });
    } else {
      turmaSelect.style.display = "none";
      turmaLabel.style.display = "none";
      turmaSelect.required = false;
    }
  });

  async function carregarCursosDisponiveis() {
    try {
      cursoSelect.innerHTML = `<option value="">Carregando cursos disponíveis...</option>`;
      const res = await fetch(`${PLANILHA_URL}?action=contagem`);
      const dados = await res.json();

      const disponiveis = CURSOS.filter(c => {
        const limite = CAPACIDADES[c] || CAPACIDADES.default;
        return dados && dados[c] && typeof dados[c].restantes === "number" && dados[c].restantes < limite && dados[c].restantes > 0;
      });

      cursoSelect.innerHTML = `<option value="">Selecione</option>`;
      CURSOS.forEach(curso => {
        const limite = CAPACIDADES[curso] || CAPACIDADES.default;
        const info = dados[curso];
        if (info && info.restantes > 0) {
          const opt = document.createElement("option");
          opt.value = curso;
          opt.textContent = `${curso} (${info.restantes}/${limite} vagas restantes)`;
          cursoSelect.appendChild(opt);
        }
      });

      if (cursoSelect.options.length === 1) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Não há clubes com vagas no momento";
        cursoSelect.appendChild(opt);
      }
    } catch {
      cursoSelect.innerHTML = `<option value="">Erro ao carregar os clubes</option>`;
      mensagem.textContent = "Erro ao carregar os clubes. Tente novamente mais tarde.";
      mensagem.style.color = "red";
    }
  }

  async function existeNome(nome) {
    try {
      const res = await fetch(`${PLANILHA_URL}?action=existeNome&nome=${encodeURIComponent(nome)}`);
      const dados = await res.json();
      return !!dados.exists;
    } catch {
      return false;
    }
  }

  formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensagem.textContent = "";
    mensagem.removeAttribute("style");

    const nome = (formulario.nome.value || "").trim();
    const serie = formulario.serie.value;
    const turma = formulario.turma.value;
    const curso = formulario.curso.value;

    if (!nome || !serie || !turma || !curso) {
      mensagem.textContent = "Preencha todos os campos obrigatórios.";
      mensagem.style.color = "red";
      return;
    }

    const duplicado = await existeNome(nome);
    if (duplicado) {
      mensagem.textContent = "Este nome já possui uma inscrição registrada.";
      mensagem.style.color = "red";
      return;
    }

    btnSubmit.classList.add("loading");
    btnSubmit.textContent = "Enviando...";

    const payload = { nome, serie, turma, curso };

    try {
      const res = await fetch(PLANILHA_URL, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const resposta = await res.json();

      if (res.ok && resposta && resposta.status === "ok" && resposta.curso) {
        const params = new URLSearchParams({ confirm: "1", curso: resposta.curso });
        window.location.href = `?${params.toString()}`;
        return;
      }

      if (resposta && resposta.status === "duplicado") {
        mensagem.textContent = "Este nome já possui uma inscrição registrada.";
        mensagem.style.color = "red";
      } else if (resposta && resposta.status === "lotado") {
        mensagem.textContent = "Este curso atingiu o limite de vagas. Escolha outro.";
        mensagem.style.color = "red";
        await carregarCursosDisponiveis();
      } else {
        mensagem.textContent = (resposta && resposta.mensagem) || "Não foi possível concluir a inscrição.";
        mensagem.style.color = "red";
      }
    } catch {
      mensagem.textContent = "Erro ao enviar a inscrição. Tente novamente.";
      mensagem.style.color = "red";
    } finally {
      btnSubmit.classList.remove("loading");
      btnSubmit.textContent = "Enviar Inscrição";
    }
  });

  carregarCursosDisponiveis();
});
