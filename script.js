
const canvas = document.getElementById("graphCanvas");
const ctx = canvas.getContext("2d");

const pointsList = document.getElementById("pointsList");
const addPointBtn = document.getElementById("addPointBtn");
const clearBtn = document.getElementById("clearBtn");
const scaleSelect = document.getElementById("scaleSelect");
const pointCount = document.getElementById("pointCount");

const colors = [
    "#5367e8",
    "#e65c74",
    "#27a77b",
    "#e6a33c",
    "#9859c9",
    "#299fba",
    "#e47c43",
    "#62758d"
];

let points = [
    { id: 1, x: 2, y: 3 }
];

let nextId = 2;

let currentBounds = null;

// NOME DOS PONTOS

function getPointName(index) {
    let name = "";
    index++;

    while (index > 0) {
        index--;
        name = String.fromCharCode(65 + (index % 26)) + name;
        index = Math.floor(index / 26);
    }

    return name;
}

// FORMATAÇÃO DOS NÚMEROS

function formatNumber(value) {
    return Number(value.toFixed(6)).toString().replace(".", ",");
}

function parseCoordinate(value) {
    if (value.trim() === "") return null;

    const normalized = value.trim().replace(",", ".");

    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
        return null;
    }

    const number = Number(normalized);

    return Number.isFinite(number) ? number : null;
}

// ADICIONAR PONTO

function addPoint(x = 0, y = 0) {
    points.push({
        id: nextId++,
        x,
        y
    });

    renderPoints();
    drawGraph();
}

// REMOVER PONTO

function removePoint(id) {
    points = points.filter(point => point.id !== id);

    renderPoints();
    drawGraph();
}

// ATUALIZAR COORDENADAS

function updatePoint(id, coordinate, value) {
    const point = points.find(p => p.id === id);

    if (!point) return;

    const number = parseCoordinate(value);

    if (number === null) {
        return;
    }

    point[coordinate] = number;

    drawGraph();
}

// CRIAR OS CAMPOS DOS PONTOS

function renderPoints() {
    pointsList.innerHTML = "";

    points.forEach((point, index) => {
        const name = getPointName(index);
        const color = colors[index % colors.length];

        const item = document.createElement("div");
        item.className = "point-item";

        item.innerHTML = `
            <div class="point-item-header">
                <div class="point-name">
                    <span class="point-color"
                        style="background: ${color}">
                    </span>
                    Ponto ${name}
                </div>

                <button class="remove-btn"
                    title="Remover ponto"
                    aria-label="Remover ponto ${name}">
                    &times;
                </button>
            </div>

            <div class="coordinate-fields">

                <div class="coordinate-field">
                    <label for="x-${point.id}">Coordenada X</label>
                    <input
                        type="text"
                        inputmode="decimal"
                        id="x-${point.id}"
                        value="${formatNumber(point.x)}"
                        placeholder="Ex: 2"
                        autocomplete="off"
                    >
                </div>

                <div class="coordinate-field">
                    <label for="y-${point.id}">Coordenada Y</label>
                    <input
                        type="text"
                        inputmode="decimal"
                        id="y-${point.id}"
                        value="${formatNumber(point.y)}"
                        placeholder="Ex: 3"
                        autocomplete="off"
                    >
                </div>

            </div>
        `;

        const xInput = item.querySelector(`#x-${point.id}`);
        const yInput = item.querySelector(`#y-${point.id}`);
        const removeButton = item.querySelector(".remove-btn");

        xInput.addEventListener("input", () => {
            updatePoint(point.id, "x", xInput.value);
        });

        yInput.addEventListener("input", () => {
            updatePoint(point.id, "y", yInput.value);
        });

        removeButton.addEventListener("click", () => {
            removePoint(point.id);
        });

        pointsList.appendChild(item);
    });

    updateCounter();
}

// CONTADOR DE PONTOS

function updateCounter() {
    const total = points.length;

    pointCount.textContent =
        `${total} ${total === 1 ? "ponto" : "pontos"}`;
}

// DESENHAR O GRÁFICO

function drawGraph() {
    const rect = canvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const width = rect.width;
    const height = rect.height;

    ctx.clearRect(0, 0, width, height);

    const scale = Number(scaleSelect.value);

    // MARGENS DO GRÁFICO

    const margin = {
        left: 45,
        right: 22,
        top: 22,
        bottom: 42
    };

    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;

    // DEFINIR OS LIMITES DOS EIXOS

    const valuesX = points.map(p => p.x);
    const valuesY = points.map(p => p.y);

    const minX = Math.min(0, ...valuesX);
    const maxX = Math.max(0, ...valuesX);

    const minY = Math.min(0, ...valuesY);
    const maxY = Math.max(0, ...valuesY);

    let rangeX = {
        min: Math.min(-5, Math.floor(minX / scale) * scale - scale),
        max: Math.max(5, Math.ceil(maxX / scale) * scale + scale)
    };

    let rangeY = {
        min: Math.min(-5, Math.floor(minY / scale) * scale - scale),
        max: Math.max(5, Math.ceil(maxY / scale) * scale + scale)
    };

    // MANTER PROPORÇÃO IGUAL NOS DOIS EIXOS

    const unitSize = Math.min(
        plotWidth / (rangeX.max - rangeX.min),
        plotHeight / (rangeY.max - rangeY.min)
    );

    const visibleX = plotWidth / unitSize;
    const visibleY = plotHeight / unitSize;

    const centerX = (rangeX.min + rangeX.max) / 2;
    const centerY = (rangeY.min + rangeY.max) / 2;

    rangeX = {
        min: centerX - visibleX / 2,
        max: centerX + visibleX / 2
    };

    rangeY = {
        min: centerY - visibleY / 2,
        max: centerY + visibleY / 2
    };

    const originX =
        margin.left + (0 - rangeX.min) * unitSize;

    const originY =
        margin.top + (rangeY.max - 0) * unitSize;

    // CONVERTER COORDENADAS

    function toCanvasX(x) {
        return margin.left + (x - rangeX.min) * unitSize;
    }

    function toCanvasY(y) {
        return margin.top + (rangeY.max - y) * unitSize;
    }

    // FUNDO

    ctx.fillStyle = "#fdfdff";
    ctx.fillRect(0, 0, width, height);

    // GRADE PONTILHADA

    ctx.save();

    ctx.strokeStyle = "#e8eaf2";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);

    const startX = Math.ceil(rangeX.min / scale);
    const endX = Math.floor(rangeX.max / scale);

    const startY = Math.ceil(rangeY.min / scale);
    const endY = Math.floor(rangeY.max / scale);

    // LINHAS VERTICAIS

    for (let i = startX; i <= endX; i++) {
        const value = Number((i * scale).toFixed(6));
        const x = toCanvasX(value);

        if (Math.abs(value) < 0.000001) continue;

        ctx.beginPath();
        ctx.moveTo(x, margin.top);
        ctx.lineTo(x, height - margin.bottom);
        ctx.stroke();
    }

    // LINHAS HORIZONTAIS

    for (let i = startY; i <= endY; i++) {
        const value = Number((i * scale).toFixed(6));
        const y = toCanvasY(value);

        if (Math.abs(value) < 0.000001) continue;

        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(width - margin.right, y);
        ctx.stroke();
    }

    ctx.restore();

    // EIXOS X E Y

    ctx.save();

    ctx.strokeStyle = "#525a72";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([]);

    // EIXO X

    if (originY >= margin.top && originY <= height - margin.bottom) {
        ctx.beginPath();
        ctx.moveTo(margin.left, originY);
        ctx.lineTo(width - margin.right, originY);
        ctx.stroke();
    }

    // EIXO Y

    if (originX >= margin.left && originX <= width - margin.right) {
        ctx.beginPath();
        ctx.moveTo(originX, margin.top);
        ctx.lineTo(originX, height - margin.bottom);
        ctx.stroke();
    }

    ctx.restore();

    // MARCAÇÕES E NÚMEROS

    ctx.fillStyle = "#858ba0";
    ctx.font = "10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const labelEvery = Math.max(
        1,
        Math.ceil(32 / (unitSize * scale))
    );

    // MARCAÇÕES DO EIXO X

    for (let i = startX; i <= endX; i++) {
        const value = Number((i * scale).toFixed(6));
        const x = toCanvasX(value);

        if (Math.abs(value) < 0.000001) continue;

        if (Math.abs(originY) <= height) {
            ctx.beginPath();
            ctx.moveTo(x, originY - 4);
            ctx.lineTo(x, originY + 4);
            ctx.strokeStyle = "#525a72";
            ctx.stroke();
        }

        if (i % labelEvery === 0) {
            const labelY = Math.min(
                height - margin.bottom + 10,
                Math.max(margin.top + 3, originY + 9)
            );

            ctx.fillText(formatNumber(value), x, labelY);
        }
    }

    // MARCAÇÕES DO EIXO Y

    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let i = startY; i <= endY; i++) {
        const value = Number((i * scale).toFixed(6));
        const y = toCanvasY(value);

        if (Math.abs(value) < 0.000001) continue;

        if (Math.abs(originX) <= width) {
            ctx.beginPath();
            ctx.moveTo(originX - 4, y);
            ctx.lineTo(originX + 4, y);
            ctx.strokeStyle = "#525a72";
            ctx.stroke();
        }

        if (i % labelEvery === 0) {
            const labelX = Math.min(
                width - margin.right,
                Math.max(margin.left + 30, originX - 9)
            );

            ctx.fillText(formatNumber(value), labelX, y);
        }
    }

    // ORIGEM (0,0)

    ctx.fillStyle = "#525a72";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";

    const zeroX = Math.min(
        width - margin.right,
        Math.max(margin.left + 16, originX - 7)
    );

    const zeroY = Math.min(
        height - margin.bottom,
        Math.max(margin.top, originY + 8)
    );

    ctx.fillText("0", zeroX, zeroY);

    // NOMES DOS EIXOS

    ctx.font = "bold 13px Inter, sans-serif";
    ctx.fillStyle = "#39425d";

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("X", width - margin.right + 5, originY);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Y", originX, 5);

    // DESENHAR PROJEÇÕES E PONTOS

    points.forEach((point, index) => {
        const x = toCanvasX(point.x);
        const y = toCanvasY(point.y);

        const color = colors[index % colors.length];

        const visible =
            x >= margin.left &&
            x <= width - margin.right &&
            y >= margin.top &&
            y <= height - margin.bottom;

        if (!visible) return;

        // PROJEÇÃO HORIZONTAL E VERTICAL

        ctx.save();

        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);

        // PROJEÇÃO ATÉ O EIXO X

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, originY);
        ctx.stroke();

        // PROJEÇÃO ATÉ O EIXO Y

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(originX, y);
        ctx.stroke();

        ctx.restore();

        // PONTO

        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);

        ctx.fillStyle = color;
        ctx.fill();

        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        // IDENTIFICAÇÃO

        ctx.fillStyle = color;
        ctx.font = "bold 12px Inter, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";

        ctx.fillText(
            getPointName(index),
            x + 9,
            y - 7
        );
    });

    currentBounds = {
        rangeX,
        rangeY,
        margin,
        unitSize
    };
}

// EVENTO: ADICIONAR PONTO

addPointBtn.addEventListener("click", () => {
    addPoint(0, 0);
});

// EVENTO: LIMPAR PONTOS

clearBtn.addEventListener("click", () => {
    points = [];

    renderPoints();
    drawGraph();
});

// EVENTO: MUDAR ESCALA

scaleSelect.addEventListener("change", () => {
    drawGraph();
});

// PERMITIR ADICIONAR PONTOS CLICANDO NO GRÁFICO

canvas.addEventListener("click", (event) => {
    if (!currentBounds) return;

    const rect = canvas.getBoundingClientRect();

    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    const { rangeX, rangeY, margin, unitSize } = currentBounds;

    if (
        mouseX < margin.left ||
        mouseX > rect.width - margin.right ||
        mouseY < margin.top ||
        mouseY > rect.height - margin.bottom
    ) {
        return;
    }

    const x = rangeX.min + (mouseX - margin.left) / unitSize;

    const y = rangeY.max - (mouseY - margin.top) / unitSize;

    const scale = Number(scaleSelect.value);

    // Ajustar o clique à escala selecionada

    const roundedX = Math.round(x / scale) * scale;
    const roundedY = Math.round(y / scale) * scale;

    addPoint(
        Number(roundedX.toFixed(6)),
        Number(roundedY.toFixed(6))
    );
});

// REDIMENSIONAR GRÁFICO

const resizeObserver = new ResizeObserver(() => {
    drawGraph();
});

resizeObserver.observe(canvas);

// INICIALIZAÇÃO

renderPoints();
drawGraph();
