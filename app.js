const url = "https://opensheet.elk.sh/1FFQb2Zsc14cQ9wChXx3m-WK5AKM4MOhlOIfswmwPvks/Produtos";
const container = document.getElementById("produtos-container");
const pesquisaInput = document.getElementById("pesquisa");
const categoriaSelect = document.getElementById("categoria");
const numeroWhatsApp = "5581999999999"; // ATUALIZE COM SEU NÚMERO

let produtos = [];
let timeout;

// 🔹 Função para sanitizar HTML
function sanitizarHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// 🔹 Função para encontrar o preço
function encontrarPreco(produto) {
    const chavesPreco = ['price', 'preço', 'preco', 'valor', 'value'];
    
    for (let chave of chavesPreco) {
        if (produto[chave] !== undefined && produto[chave] !== null && produto[chave] !== '') {
            return produto[chave];
        }
    }
    return null;
}

// 🔹 Função para formatar preço
function formatarPreco(price) {
    if (!price && price !== 0) return 'Consulte o valor';
    
    const priceStr = String(price).trim();
    if (priceStr === '' || priceStr === 'null' || priceStr === 'undefined') {
        return 'Consulte o valor';
    }
    
    const cleaned = priceStr.replace(/[^\d,.]/g, '');
    if (cleaned === '') return 'Consulte o valor';
    
    const normalized = cleaned.replace(',', '.');
    const numero = parseFloat(normalized);
    
    if (!isNaN(numero) && numero > 0) {
        return `R$ ${numero.toFixed(2).replace('.', ',')}`;
    } else {
        return 'Consulte o valor';
    }
}

// 🔹 Função para validar dados do produto
function validarProduto(produto) {
    if (!produto) return false;
    const temNome = produto.name && produto.name.trim() !== '';
    return temNome;
}

// 🔹 Carrega produtos da planilha
async function carregarProdutos() {
    try {
        container.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Carregando cardápio...</p>
            </div>
        `;

        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Erro HTTP! status: ${response.status}`);
        }
        
        const dados = await response.json();
        produtos = dados.filter(validarProduto);

        if (produtos.length === 0) {
            container.innerHTML = `
                <div class="error">
                    <p>⚠️ Nenhum produto encontrado</p>
                    <p>Verifique a planilha de produtos.</p>
                    <button onclick="carregarProdutos()" class="btn">Tentar Novamente</button>
                </div>
            `;
            return;
        }

        preencherCategorias();
        exibirProdutos(produtos);
        
    } catch (error) {
        console.error("Erro ao carregar produtos:", error);
        container.innerHTML = `
            <div class="error">
                <p>😕 Erro ao carregar cardápio</p>
                <p>${error.message}</p>
                <button onclick="carregarProdutos()" class="btn">Tentar Novamente</button>
            </div>
        `;
    }
}

// 🔹 Exibe os produtos filtrados
function exibirProdutos(lista) {
    container.innerHTML = "";

    if (lista.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <p>🔍 Nenhum produto encontrado</p>
                <p>Tente alterar os filtros de pesquisa.</p>
            </div>
        `;
        return;
    }

    lista.forEach((produto) => {
        const card = document.createElement("div");
        card.classList.add("card");
        
        const disponivel = produto.available?.toLowerCase() === "true";
        if (!disponivel) card.classList.add("inativo");

        const preco = encontrarPreco(produto);
        const precoFormatado = formatarPreco(preco);

        // Imagem com fallback temático
        const imagem = produto.image && produto.image.trim() !== '' 
            ? produto.image 
            : `https://via.placeholder.com/300x200/2a2a2a/FFD700?text=${encodeURIComponent(produto.name.substring(0, 15))}`;

        // Verifica se é um combo para adicionar badge promocional
        const isCombo = produto.category?.toLowerCase().includes('combo');
        
        card.innerHTML = `
            <div class="card-image-container">
                ${isCombo ? '<div class="promo-badge">🔥 PROMOÇÃO</div>' : ''}
                <img src="${imagem}" 
                     alt="${sanitizarHTML(produto.name)}"
                     onerror="this.src='https://via.placeholder.com/300x200/2a2a2a/FFD700?text=Lanchonete+Murillo'">
            </div>
            <div class="card-content">
                <h2>${sanitizarHTML(produto.name)}</h2>
                <p class="description">${sanitizarHTML(produto.description || 'Delicioso produto da Lanchonete do Murillo')}</p>
                <p class="price">${precoFormatado}</p>
                ${produto.category ? `<span class="category-tag">${sanitizarHTML(produto.category)}</span>` : ''}
                <button class="btn ${!disponivel ? 'inativo' : ''}" 
                    ${!disponivel ? 'disabled' : ''}
                    onclick="fazerPedido('${produto.name.replace(/'/g, "\\'")}')">
                    ${!disponivel ? '⛔ Indisponível' : '📱 Fazer Pedido'}
                </button>
            </div>
        `;

        container.appendChild(card);
    });
}

// 🔹 Preenche o select de categorias
function preencherCategorias() {
    while (categoriaSelect.children.length > 1) {
        categoriaSelect.removeChild(categoriaSelect.lastChild);
    }

    const categorias = [...new Set(produtos
        .map((p) => p.category?.trim())
        .filter(cat => cat && cat !== '')
    )];

    categorias.sort().forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        categoriaSelect.appendChild(option);
    });
}

// 🔹 Função de pedido via WhatsApp
function fazerPedido(produtoNome) {
    const mensagem = `Olá! Gostaria de pedir: ${produtoNome}`;
    const urlWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagem)}`;
    window.open(urlWhatsApp, '_blank', 'noopener,noreferrer');
}

// 🔹 Filtra produtos
function filtrarProdutos() {
    const termo = pesquisaInput.value.toLowerCase().trim();
    const categoria = categoriaSelect.value;

    const filtrados = produtos.filter((p) => {
        const nomeMatch = p.name?.toLowerCase().includes(termo) || false;
        const descMatch = p.description?.toLowerCase().includes(termo) || false;
        const categoriaMatch = categoria === "" || p.category?.toLowerCase() === categoria.toLowerCase();
        
        return (nomeMatch || descMatch) && categoriaMatch;
    });

    exibirProdutos(filtrados);
}

// 🔹 Limpar filtros
function limparFiltros() {
    pesquisaInput.value = '';
    categoriaSelect.value = '';
    exibirProdutos(produtos);
}

// 🔹 Eventos
pesquisaInput.addEventListener("input", () => {
    clearTimeout(timeout);
    timeout = setTimeout(filtrarProdutos, 300);
});

categoriaSelect.addEventListener("change", filtrarProdutos);

// 🔹 Inicialização
document.addEventListener('DOMContentLoaded', function() {
    carregarProdutos();
    
    // Adiciona botão de limpar filtros
    if (!document.getElementById('limpar-filtros')) {
        const btnLimpar = document.createElement('button');
        btnLimpar.id = 'limpar-filtros';
        btnLimpar.className = 'btn btn-secondary';
        btnLimpar.textContent = '🔄 Limpar Filtros';
        btnLimpar.onclick = limparFiltros;
        
        const filters = document.querySelector('.filters');
        if (filters) {
            filters.appendChild(btnLimpar);
        }
    }
});