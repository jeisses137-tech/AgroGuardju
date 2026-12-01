
const form = document.getElementById("formRegistro");
const lista = document.getElementById("listaRegistros");
const mensagem = document.getElementById("mensagem");
const conexao = document.getElementById("conexao");

const NOME_BANCO = "AgroGuardDB";
const VERSAO_BANCO = 1;
const TABELA = "registros";

let banco;

// Abrir banco de dados local
function abrirBanco() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(NOME_BANCO, VERSAO_BANCO);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(TABELA)) {
                db.createObjectStore(TABELA, {
                    keyPath: "id",
                    autoIncrement: true
                });
            }
        };

        request.onsuccess = (event) => {
            resolve(event.target.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

// Salvar registro
function salvarRegistro(registro) {
    return new Promise((resolve, reject) => {
        const transacao = banco.transaction(TABELA, "readwrite");
        const tabela = transacao.objectStore(TABELA);

        const request = tabela.add(registro);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Buscar registros
function buscarRegistros() {
    return new Promise((resolve, reject) => {
        const transacao = banco.transaction(TABELA, "readonly");
        const tabela = transacao.objectStore(TABELA);

        const request = tabela.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Excluir registro
function excluirRegistro(id) {
    return new Promise((resolve, reject) => {
        const transacao = banco.transaction(TABELA, "readwrite");
        const tabela = transacao.objectStore(TABELA);

        const request = tabela.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// Atualizar indicador de internet
function atualizarConexao() {
    if (navigator.onLine) {
        conexao.textContent = "🟢 Conectado à internet";
    } else {
        conexao.textContent = "🟠 Sem internet";
    }
}

window.addEventListener("online", atualizarConexao);
window.addEventListener("offline", atualizarConexao);

// Exibir histórico
async function atualizarHistorico() {
    try {
        const registros = await buscarRegistros();

        lista.innerHTML = "";

        if (registros.length === 0) {
            lista.innerHTML = "<p>Nenhum registro realizado ainda.</p>";
            return;
        }

        registros.sort((a, b) => b.id - a.id);

        registros.forEach((registro) => {
            const item = document.createElement("article");
            item.className = "registro-item";

            const titulo = document.createElement("h3");
            titulo.textContent = registro.categoria;

            const area = document.createElement("p");
            area.textContent = "Área: " + registro.area;

            const data = document.createElement("p");
            data.textContent = "Data: " + registro.data;

            const descricao = document.createElement("p");
            descricao.textContent = "Observação: " +
                (registro.observacao || "Não informada");

            const status = document.createElement("p");
            status.textContent = "Status: " + registro.status;

            const imagem = document.createElement("img");
            imagem.src = URL.createObjectURL(registro.foto);
            imagem.alt = "Fotografia registrada do cultivo";

            const excluir = document.createElement("button");
            excluir.textContent = "Excluir registro";

            excluir.addEventListener("click", async () => {
                const confirmar = confirm(
                    "Deseja realmente excluir este registro?"
                );

                if (confirmar) {
                    await excluirRegistro(registro.id);
                    atualizarHistorico();
                }
            });

            item.append(
                titulo,
                area,
                data,
                descricao,
                status,
                imagem,
                excluir
            );

            lista.appendChild(item);
        });

    } catch (erro) {
        console.error("Erro ao carregar histórico:", erro);
        lista.textContent = "Não foi possível carregar os registros.";
    }
}

// Cadastrar fotografia
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const area = document.getElementById("area").value.trim();
    const categoria = document.getElementById("categoria").value;
    const arquivo = document.getElementById("foto").files[0];
    const observacao = document.getElementById("observacao").value.trim();

    if (!area || !categoria || !arquivo) {
        mensagem.textContent = "Preencha os campos obrigatórios.";
        return;
    }

    if (!arquivo.type.startsWith("image/")) {
        mensagem.textContent = "Selecione um arquivo de imagem válido.";
        return;
    }

    if (arquivo.size > 10 * 1024 * 1024) {
        mensagem.textContent = "A imagem deve ter até 10 MB.";
        return;
    }

    const registro = {
        area,
        categoria,
        observacao,
        foto: arquivo,
        data: new Date().toLocaleString("pt-BR"),
        status: "Aguardando integração da análise por IA",
        criadoEm: Date.now()
    };

    try {
        mensagem.textContent = "Salvando registro...";

        await salvarRegistro(registro);

        form.reset();

        mensagem.textContent =
            "Registro salvo com sucesso no dispositivo!";

        await atualizarHistorico();

    } catch (erro) {
        console.error("Erro ao salvar:", erro);

        mensagem.textContent =
            "Não foi possível salvar. Verifique o espaço disponível.";
    }
});

// Inicialização
async function iniciarAgroGuard() {
    try {
        banco = await abrirBanco();

        atualizarConexao();
        await atualizarHistorico();

    } catch (erro) {
        console.error("Erro ao iniciar AgroGuard:", erro);

        mensagem.textContent =
            "Não foi possível iniciar o armazenamento local.";
    }
}

// Registrar suporte offline da plataforma
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .catch((erro) => {
                console.error("Erro no Service Worker:", erro);
            });
    });
}

iniciarAgroGuard();
