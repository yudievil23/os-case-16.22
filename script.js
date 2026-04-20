let ordensServico = JSON.parse(localStorage.getItem('osManager_dados')) || [];
let configFinanceira = JSON.parse(localStorage.getItem('osManager_config')) || { salarioBase: 0, percentualComissao: 0 };
let currentMonthFilter = '';

const formatarMoeda = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const gerarNumeroOS = () => Math.floor(Math.random() * 10000000) + 1000;

window.addEventListener('DOMContentLoaded', () => {
    const now = new Date();
    const mesAno = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    document.getElementById('dataOS').value = mesAno;
    document.getElementById('filtroMes').value = mesAno;
    document.getElementById('salarioBase').value = configFinanceira.salarioBase;
    document.getElementById('percentualComissao').value = configFinanceira.percentualComissao;
    currentMonthFilter = mesAno;
    atualizarTudo();
});

function perguntarCategoria() {
    const modelo = document.getElementById('modelo').value;
    const servico = document.getElementById('servico').value;
    const valor = document.getElementById('valorCobrado').value;
    if(!modelo || !servico || !valor) return alert("Preencha os campos obrigatórios!");
    document.getElementById('modalCategoria').classList.remove('hidden');
}

function fecharModalCategoria() {
    document.getElementById('modalCategoria').classList.add('hidden');
}

function salvarOSComCategoria(cat) {
    const novaOS = {
        id: Date.now().toString(),
        numeroOS: gerarNumeroOS(),
        categoria: cat,
        modelo: document.getElementById('modelo').value,
        servico: document.getElementById('servico').value,
        valorCobrado: parseFloat(document.getElementById('valorCobrado').value) || 0,
        valorPeca: parseFloat(document.getElementById('valorPeca').value) || 0,
        taxaEntrega: parseFloat(document.getElementById('taxaEntrega').value) || 0,
        data: document.getElementById('dataOS').value + "-01T12:00:00"
    };
    ordensServico.unshift(novaOS);
    salvarLocal();
    limparForm();
    fecharModalCategoria();
    atualizarTudo();
}

function atualizarTudo() {
    const listaFiltrada = ordensServico.filter(os => {
        if(!currentMonthFilter) return true;
        return os.data.startsWith(currentMonthFilter);
    });
    renderizarTabela('listaOSGeral', listaFiltrada.filter(os => os.categoria === 'geral'));
    renderizarTabela('listaOSLoja', listaFiltrada.filter(os => os.categoria === 'loja'));
    atualizarResumo('Geral', listaFiltrada.filter(os => os.categoria === 'geral'));
    atualizarResumo('Loja', listaFiltrada.filter(os => os.categoria === 'loja'));
    calcularComissaoGlobal(listaFiltrada);
    salvarLocal();
}

function renderizarTabela(idElemento, lista) {
    const tbody = document.getElementById(idElemento);
    tbody.innerHTML = '';
    if(lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-4 text-center text-gray-500">Vazio</td></tr>`;
        return;
    }
    lista.forEach(os => {
        const lucro = os.valorCobrado - os.valorPeca - os.taxaEntrega;
        tbody.innerHTML += `
            <tr class="hover:bg-dark-700 transition">
                <td class="py-2 text-xs font-mono">#${os.numeroOS}</td>
                <td class="py-2 text-sm">${os.modelo}</td>
                <td class="py-2 text-sm">${os.servico}</td>
                <td class="py-2 text-sm text-right">${formatarMoeda(os.valorCobrado)}</td>
                <td class="py-2 text-sm text-right font-bold ${lucro >=0 ? 'text-green-500' : 'text-red-500'}">${formatarMoeda(lucro)}</td>
                <td class="py-2 text-right">
                    <button onclick="editarOS('${os.id}')" class="text-blue-400 mr-2"><i class="fas fa-edit"></i></button>
                    <button onclick="deletarOS('${os.id}')" class="text-red-400"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

function atualizarResumo(tipo, lista) {
    const faturado = lista.reduce((a, b) => a + b.valorCobrado, 0);
    const pecas = lista.reduce((a, b) => a + b.valorPeca, 0);
    const entregas = lista.reduce((a, b) => a + b.taxaEntrega, 0);
    const lucro = faturado - pecas - entregas;
    document.getElementById(`totalFaturado${tipo}`).textContent = formatarMoeda(faturado);
    document.getElementById(`totalPecas${tipo}`).textContent = formatarMoeda(pecas);
    document.getElementById(`totalEntregas${tipo}`).textContent = formatarMoeda(entregas);
    document.getElementById(`totalLucro${tipo}`).textContent = formatarMoeda(lucro);
}

function calcularComissaoGlobal(lista) {
    const salarioBase = parseFloat(document.getElementById('salarioBase').value) || 0;
    const perc = parseFloat(document.getElementById('percentualComissao').value) || 0;
    const lucroTotalMes = lista.reduce((a, b) => a + (b.valorCobrado - b.valorPeca - b.taxaEntrega), 0);
    const comissao = lucroTotalMes * (perc / 100);
    document.getElementById('valorComissao').textContent = formatarMoeda(comissao);
    document.getElementById('salarioTotal').textContent = formatarMoeda(salarioBase + comissao);
    configFinanceira = { salarioBase, percentualComissao: perc };
    localStorage.setItem('osManager_config', JSON.stringify(configFinanceira));
}

function deletarOS(id) {
    if(confirm("Deseja excluir este registro?")) {
        ordensServico = ordensServico.filter(os => os.id !== id);
        atualizarTudo();
    }
}

function filtrarPorMes() {
    currentMonthFilter = document.getElementById('filtroMes').value;
    atualizarTudo();
}

function limparFiltro() {
    document.getElementById('filtroMes').value = '';
    currentMonthFilter = '';
    atualizarTudo();
}

function salvarLocal() {
    localStorage.setItem('osManager_dados', JSON.stringify(ordensServico));
}

function limparForm() {
    ['modelo', 'servico', 'valorCobrado', 'valorPeca', 'taxaEntrega'].forEach(id => {
        document.getElementById(id).value = (id.includes('valor') || id.includes('taxa')) ? '0' : '';
    });
}

function editarOS(id) {
    const os = ordensServico.find(x => x.id === id);
    if(!os) return;
    document.getElementById('editId').value = os.id;
    document.getElementById('editModelo').value = os.modelo;
    document.getElementById('editServico').value = os.servico;
    document.getElementById('editValorCobrado').value = os.valorCobrado;
    document.getElementById('editValorPeca').value = os.valorPeca;
    document.getElementById('editTaxaEntrega').value = os.taxaEntrega;
    document.getElementById('modalEdicao').classList.remove('hidden');
}

function salvarEdicao() {
    const id = document.getElementById('editId').value;
    const index = ordensServico.findIndex(x => x.id === id);
    if(index !== -1) {
        ordensServico[index].modelo = document.getElementById('editModelo').value;
        ordensServico[index].servico = document.getElementById('editServico').value;
        ordensServico[index].valorCobrado = parseFloat(document.getElementById('editValorCobrado').value);
        ordensServico[index].valorPeca = parseFloat(document.getElementById('editValorPeca').value);
        ordensServico[index].taxaEntrega = parseFloat(document.getElementById('editTaxaEntrega').value);
        fecharModal();
        atualizarTudo();
    }
}

function fecharModal() { document.getElementById('modalEdicao').classList.add('hidden'); }

function abrirModalSincronizacao() {
    const campoToken = document.getElementById('tokenSincronizacao');
    const dadosMes = ordensServico.filter(os => {
        if(!currentMonthFilter) return true;
        return os.data.startsWith(currentMonthFilter);
    });
    
    if (dadosMes.length === 0) {
        campoToken.value = "";
        alert("Não há dados filtrados para exportar.");
    } else {
        const stringDados = JSON.stringify(dadosMes);
        const token = btoa(unescape(encodeURIComponent(stringDados)));
        campoToken.value = token;
    }
    document.getElementById('modalSincronizacao').classList.remove('hidden');
}

function fecharModalSincronizacao() {
    document.getElementById('modalSincronizacao').classList.add('hidden');
}

function copiarToken() {
    const campoToken = document.getElementById('tokenSincronizacao');
    campoToken.select();
    document.execCommand('copy');
    alert("Código de transferência copiado!");
}

function importarDados() {
    const token = document.getElementById('tokenSincronizacao').value.trim();
    if (!token) return alert("Cole o código antes de importar.");
    try {
        const stringDados = decodeURIComponent(escape(atob(token)));
        const novosDados = JSON.parse(stringDados);
        if (confirm(`Importar ${novosDados.length} registros? Registros duplicados serão ignorados.`)) {
            const idsExistentes = new Set(ordensServico.map(os => os.id));
            const filtrados = novosDados.filter(os => !idsExistentes.has(os.id));
            ordensServico = [...filtrados, ...ordensServico];
            salvarLocal();
            atualizarTudo();
            alert("Importação concluída!");
            fecharModalSincronizacao();
        }
    } catch (e) {
        alert("Erro: O código colado é inválido.");
    }
}