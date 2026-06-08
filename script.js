const btnSimular = document.getElementById('btn-simular');
const divErro = document.getElementById('mensagem-erro');
const divResultados = document.getElementById('resultados-simulacao');
const btnNovaRaridade = document.getElementById('btn-nova-raridade');
const tooltipLimite = document.getElementById('tooltip-limite');
const containerRaridades = document.getElementById('configuracao-raridades');

let meuGrafico = null;

// --- LÓGICA DE ADICIONAR NOVOS BLOCOS DE RARIDADE ---
let qtdBlocosCustom = 0;

// Array com as cores predefinidas em ordem: 1=Amarelo, 2=Rosa, 3=Laranja
let coresDisponiveis = [
    { hex: '#f1c40f', id: 1 }, // Amarelo
    { hex: '#ff9ff3', id: 2 }, // Rosa
    { hex: '#e67e22', id: 3 }  // Laranja
];

btnNovaRaridade.addEventListener('click', function() {
    if (qtdBlocosCustom >= 3) return;

    // Organiza a fila para garantir a ordem correta (1, 2, 3)
    coresDisponiveis.sort((a, b) => a.id - b.id);
    const corObjeto = coresDisponiveis.shift(); // Tira a primeira cor da fila
    const corEscolhida = corObjeto.hex;
    
    qtdBlocosCustom++;

    const novoBloco = document.createElement('div');
    novoBloco.className = 'card card-custom';
    novoBloco.style.borderTopColor = corEscolhida;
    
    novoBloco.innerHTML = `
        <span class="btn-remover-card" title="Apagar Raridade">X</span>
        
        <input type="text" class="input-titulo-raridade" placeholder="NOME DA RARIDADE" 
               style="color: ${corEscolhida}; font-size: 1.17em; font-weight: bold; background: transparent; border: none; text-align: center; margin-top: 0; padding: 0; box-shadow: none;">
        
        <label style="margin-top: 15px; display: inline-block;">Nome do Item:</label>
        <input type="text" class="input-nome" placeholder="Ex: Item Custom">
        
        <label>Probabilidade (%):</label>
        <input type="number" class="input-prob" placeholder="Ex: 1" min="0" max="100">
        
        <label style="color: #a8a8b3; font-size: 14px;">Garantia (Caixas):</label>
        <input type="number" class="input-gar" placeholder="Ex: 50 (Opcional)" min="1">
    `;

    containerRaridades.appendChild(novoBloco);

    // Evento para o botão de apagar (X)
    novoBloco.querySelector('.btn-remover-card').addEventListener('click', function() {
        novoBloco.remove();
        qtdBlocosCustom--;
        coresDisponiveis.push(corObjeto); // Devolve o objeto da cor para a fila
        atualizarBotaoAdicionar();
    });

    atualizarBotaoAdicionar();
});

// Atualiza o botão e o tooltip do limite
function atualizarBotaoAdicionar() {
    if (qtdBlocosCustom >= 3) {
        btnNovaRaridade.disabled = true;
        btnNovaRaridade.innerText = "Limite Atingido";
        tooltipLimite.style.display = "inline-block"; // Mostra o tooltip
    } else {
        btnNovaRaridade.disabled = false;
        btnNovaRaridade.innerText = "+ Adicionar Nova Raridade";
        tooltipLimite.style.display = "none"; // Esconde o tooltip
    }
}

// --- LÓGICA PRINCIPAL DO SIMULADOR ---
btnSimular.addEventListener('click', function() {
    divErro.innerHTML = "";
    divResultados.innerHTML = "";
    if (meuGrafico) meuGrafico.destroy();

    const qtdAberturas = parseInt(document.getElementById('qtd-aberturas').value) || 0;
    if (qtdAberturas <= 0) {
        divErro.innerHTML = "ERRO: Digite uma quantidade válida de caixas para simular.";
        return;
    }

    // MAPEAMENTO DINÂMICO DOS DADOS
    const cards = document.querySelectorAll('.card');
    let dadosRaridades = [];
    let somaTotal = 0;

    for (let i = 0; i < cards.length; i++) {
        let card = cards[i];
        let isCustom = card.classList.contains('card-custom');
        
        let nomeRaridade = isCustom 
            ? card.querySelector('.input-titulo-raridade').value || `CUSTOM ${i}` 
            : card.querySelector('.raridade-titulo').innerText;
            
        let corRef = isCustom ? card.style.borderTopColor : card.querySelector('.raridade-titulo').style.color;

        let objData = {
            id: i,
            raridade: nomeRaridade.toUpperCase(),
            nomeItem: card.querySelector('.input-nome').value || "Não Nomeado",
            prob: parseFloat(card.querySelector('.input-prob').value) || 0,
            garantia: parseInt(card.querySelector('.input-gar').value) || 0,
            cor: corRef,
            contAbsoluto: 0,
            secaAtual: 0 
        };

        somaTotal += objData.prob;
        dadosRaridades.push(objData);
    }

    // VALIDAÇÕES MATEMÁTICAS
    if (Math.round(somaTotal) !== 100) {
        divErro.innerHTML = `ERRO: A soma de todas as probabilidades deve ser exatamente 100%. Soma atual: ${somaTotal}%.`;
        return;
    }

    for (let i = 0; i < dadosRaridades.length - 1; i++) {
        if (dadosRaridades[i].prob < dadosRaridades[i+1].prob) {
            divErro.innerHTML = "ERRO LÓGICO: As probabilidades devem seguir uma ordem decrescente da raridade mais comum para a mais rara.";
            return;
        }
    }

    // O LOOP DE SIMULAÇÃO (Sorteio)
    for (let i = 0; i < qtdAberturas; i++) {
        let indiceSorteado = -1;

        // A) Verifica Garantias (Prioridade de baixo para cima / mais raro primeiro)
        for (let j = dadosRaridades.length - 1; j >= 0; j--) {
            if (dadosRaridades[j].garantia > 0 && dadosRaridades[j].secaAtual >= (dadosRaridades[j].garantia - 1)) {
                indiceSorteado = j;
                break;
            }
        }

        // B) Sorteio Normal Aleatório
        if (indiceSorteado === -1) {
            let sorteio = Math.random() * 100;
            let probAcumulada = 0;
            
            for (let j = 0; j < dadosRaridades.length; j++) {
                probAcumulada += dadosRaridades[j].prob;
                if (sorteio < probAcumulada) {
                    indiceSorteado = j;
                    break;
                }
            }
        }
        
        // C) Atualiza contadores
        for (let j = 0; j < dadosRaridades.length; j++) {
            if (j === indiceSorteado) {
                dadosRaridades[j].contAbsoluto++;
                dadosRaridades[j].secaAtual = 0;
            } else {
                dadosRaridades[j].secaAtual++;
            }
        }
    }

    // PREPARANDO SAÍDA DE DADOS (Tabela e Gráfico)
    let avisosGarantia = dadosRaridades
        .filter(d => d.garantia > 0)
        .map(d => `<span style="color:${d.cor}">${d.raridade} (${d.garantia})</span>`);
        
    let textoGarantia = avisosGarantia.length > 0 
        ? `<p style="color: #a8a8b3; font-size: 14px;"><i>* Sistemas de Garantia ativos (caixas): ${avisosGarantia.join(', ')}</i></p>` 
        : "";

    let linhasTabela = "";
    let labelsGrafico = [];
    let probsTeoricas = [];
    let freqsRelativas = [];

    dadosRaridades.forEach(d => {
        let freqRel = ((d.contAbsoluto / qtdAberturas) * 100).toFixed(2);
        
        linhasTabela += `
            <tr>
                <td style="color: ${d.cor}; font-weight: bold;">${d.raridade}</td>
                <td>${d.nomeItem}</td>
                <td>${d.prob}%</td>
                <td><b>${d.contAbsoluto}</b></td>
                <td>${freqRel}%</td>
            </tr>
        `;
        
        labelsGrafico.push(d.raridade);
        probsTeoricas.push(d.prob);
        freqsRelativas.push(freqRel);
    });

    divResultados.innerHTML = `
        <h2>Resultados da Simulação (${qtdAberturas} caixas)</h2>
        ${textoGarantia}
        <table>
            <tr>
                <th>Raridade</th>
                <th>Nome do Item</th>
                <th>Probabilidade Teórica</th>
                <th>Freq. Absoluta (Qtd)</th>
                <th>Freq. Relativa (%)</th>
            </tr>
            ${linhasTabela}
        </table>
    `;

    // RENDERIZAR O GRÁFICO (Chart.js)
    const ctx = document.getElementById('graficoResultados').getContext('2d');
    meuGrafico = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labelsGrafico,
            datasets: [
                {
                    label: 'Probabilidade Teórica (%)',
                    data: probsTeoricas,
                    backgroundColor: 'rgba(54, 162, 235, 0.5)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Frequência Relativa (%)',
                    data: freqsRelativas,
                    backgroundColor: 'rgba(255, 99, 132, 0.5)',
                    borderColor: 'rgba(255, 99, 132, 1)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true, title: { display: true, text: 'Porcentagem (%)' } }
            }
        }
    });
});