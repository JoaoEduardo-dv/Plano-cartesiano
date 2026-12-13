
const canvas = document.getElementById("graphCanvas");
const ctx = canvas.getContext("2d");

const pointsList = document.getElementById("pointsList");
const addPointBtn = document.getElementById("addPointBtn");
const clearBtn = document.getElementById("clearBtn");
const scaleSelect = document.getElementById("scaleSelect");
const pointCount = document.getElementById("pointCount");

const trajectoryPoints = document.getElementById("trajectoryPoints");
const lineType = document.getElementById("lineType");
const addTrajectoryBtn = document.getElementById("addTrajectoryBtn");
const trajectoriesList = document.getElementById("trajectoriesList");
const trajectoryFeedback = document.getElementById("trajectoryFeedback");

const curveOptions = document.getElementById("curveOptions");
const curveIntensity = document.getElementById("curveIntensity");
const intensityValue = document.getElementById("intensityValue");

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

const trajectoryColors = [
    "#e65c74",
    "#27a77b",
    "#e6a33c",
    "#9859c9",
    "#299fba",
    "#e47c43",
    "#5367e8",
    "#d34eae"
];

const typeNames = {
    straight: "Linha reta",
    step: "Linha degrau",
    parabola: "Parábola",
    cubic: "Curva cúbica",
    spline: "Spline",
    bezier: "Curva de Bézier",
    exponential: "Exponencial",
    logarithmic: "Logarítmica",
    sine: "Senoidal"
};

let points = [
    { id: 1, x: 2, y: 3 }
];

let trajectories = [];

let nextPointId = 2;
let nextTrajectoryId = 1;

let currentBounds = null;

// NOMES DOS PONTOS

function getPointName(index) {
    let name = "";
    index++;

    while (index > 0) {
        index--;
        name = String.fromCharCode(65 + index % 26) + name;
        index = Math.floor(index / 26);
    }

    return name;
}

function getPointLabel(id) {
    const index = points.findIndex(point => point.id === id);
    return index === -1 ? "?" : getPointName(index);
}

// FORMATAÇÃO

function formatNumber(value) {
    return Number(value.toFixed(6))
        .toString()
        .replace(".", ",");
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
        id: nextPointId++,
        x,
        y
    });

    renderPoints();
    renderTrajectoryPointOptions();
    drawGraph();
}

// REMOVER PONTO

function removePoint(id) {
    points = points.filter(point => point.id !== id);

    // Remover trajetórias que perderam pontos
    trajectories = trajectories.filter(trajectory => {
        trajectory.pointIds = trajectory.pointIds.filter(
            pointId => points.some(point => point.id === pointId)
        );

        return trajectory.pointIds.length >= 2;
    });

    renderPoints();
    renderTrajectoryPointOptions();
    renderTrajectories();
    drawGraph();
}

// ATUALIZAR COORDENADAS

function updatePoint(id, coordinate, value) {
    const point = points.find(p => p.id === id);

    if (!point) return;

    const number = parseCoordinate(value);

    if (number === null) return;

    point[coordinate] = number;

    drawGraph();
}

// RENDERIZAR PONTOS

function renderPoints() {
    pointsList.innerHTML = "";

    points.forEach((point, index) => {
        const color = colors[index % colors.length];

        const item = document.createElement("div");
        item.className = "point-item";

        item.innerHTML = `
            <div class="point-item-header">
                <div class="point-name">
                    <span class="point-color"
                        style="background:${color}">
                    </span>
                    Ponto ${getPointName(index)}
                </div>

                <button class="remove-btn" title="Remover ponto">
                    &times;
                </button>
            </div>

            <div class="coordinate-fields">
                <div class="coordinate-field">
                    <label>Coordenada X</label>
                    <input
                        type="text"
                        inputmode="decimal"
                        value="${formatNumber(point.x)}"
                        autocomplete="off"
                    >
                </div>

                <div class="coordinate-field">
                    <label>Coordenada Y</label>
                    <input
                        type="text"
                        inputmode="decimal"
                        value="${formatNumber(point.y)}"
                        autocomplete="off"
                    >
                </div>
            </div>
        `;

        const inputs = item.querySelectorAll("input");

        inputs[0].addEventListener("input", () => {
            updatePoint(point.id, "x", inputs[0].value);
        });

        inputs[1].addEventListener("input", () => {
            updatePoint(point.id, "y", inputs[1].value);
        });

        item.querySelector(".remove-btn").addEventListener("click", () => {
            removePoint(point.id);
        });

        pointsList.appendChild(item);
    });

    pointCount.textContent =
        `${points.length} ${points.length === 1 ? "ponto" : "pontos"}`;
}

// SELEÇÃO DE PONTOS PARA TRAJETÓRIAS

function renderTrajectoryPointOptions() {
    const selected = getSelectedPointIds();

    trajectoryPoints.innerHTML = "";

    if (points.length === 0) {
        trajectoryPoints.innerHTML = `
            <p class="helper-text">Adicione pontos primeiro.</p>
        `;
        return;
    }

    points.forEach((point, index) => {
        const color = colors[index % colors.length];

        const label = document.createElement("label");
        label.className = "trajectory-point-option";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = point.id;
        checkbox.checked = selected.includes(point.id);

        const dot = document.createElement("span");
        dot.className = "option-color";
        dot.style.background = color;

        const text = document.createElement("span");
        text.textContent = `Ponto ${getPointName(index)} (${formatNumber(point.x)}, ${formatNumber(point.y)})`;

        label.append(checkbox, dot, text);

        trajectoryPoints.appendChild(label);
    });
}

function getSelectedPointIds() {
    return Array.from(
        trajectoryPoints.querySelectorAll("input:checked")
    ).map(input => Number(input.value));
}

// ADICIONAR TRAJETÓRIA

function addTrajectory() {
    const selectedIds = getSelectedPointIds();

    if (selectedIds.length < 2) {
        showFeedback(
            "Selecione pelo menos dois pontos para criar uma trajetória.",
            "error"
        );
        return;
    }

    const type = lineType.value;

    const trajectory = {
        id: nextTrajectoryId++,
        pointIds: selectedIds,
        type,
        intensity: Number(curveIntensity.value),
        color: trajectoryColors[
            (nextTrajectoryId - 2) % trajectoryColors.length
        ]
    };

    trajectories.push(trajectory);

    renderTrajectories();
    drawGraph();

    showFeedback("Trajetória adicionada com sucesso!", "success");

    // Desmarcar pontos após adicionar
    trajectoryPoints.querySelectorAll("input").forEach(input => {
        input.checked = false;
    });
}

// MENSAGENS

function showFeedback(message, type) {
    trajectoryFeedback.textContent = message;
    trajectoryFeedback.className = `feedback ${type}`;
}

// REMOVER TRAJETÓRIA

function removeTrajectory(id) {
    trajectories = trajectories.filter(item => item.id !== id);

    renderTrajectories();
    drawGraph();
}

// LISTA DE TRAJETÓRIAS

function renderTrajectories() {
    trajectoriesList.innerHTML = "";

    if (trajectories.length === 0) {
        trajectoriesList.innerHTML = `
            <div class="empty-trajectories">
                Nenhuma trajetória adicionada ainda.
            </div>
        `;
        return;
    }

    trajectories.forEach(trajectory => {
        const item = document.createElement("div");
        item.className = "trajectory-item";

        const names = trajectory.pointIds.map(getPointLabel);

        const info = document.createElement("div");
        info.className = "trajectory-info";

        const color = document.createElement("span");
        color.className = "trajectory-color";
        color.style.background = trajectory.color;

        const description = document.createElement("div");
        description.className = "trajectory-description";

        const title = document.createElement("span");
        title.textContent = typeNames[trajectory.type];

        const subtitle = document.createElement("small");
        subtitle.textContent = names.join(" → ");

        description.append(title, subtitle);
        info.append(color, description);

        const remove = document.createElement("button");
        remove.className = "remove-trajectory";
        remove.textContent = "×";
        remove.title = "Remover trajetória";

        remove.addEventListener("click", () => {
            removeTrajectory(trajectory.id);
        });

        item.append(info, remove);
        trajectoriesList.appendChild(item);
    });
}

// CONTROLE DAS OPÇÕES DE CURVA

function updateCurveOptions() {
    const type = lineType.value;

    const hasIntensity = [
        "parabola",
        "cubic",
        "bezier",
        "exponential",
        "logarithmic",
        "sine"
    ].includes(type);

    curveOptions.classList.toggle("active", hasIntensity);
}

lineType.addEventListener("change", updateCurveOptions);

curveIntensity.addEventListener("input", () => {
    intensityValue.textContent = `${curveIntensity.value}%`;
});

// DESENHO DE UMA LINHA

function drawPath(pointsArray, color) {
    if (pointsArray.length < 2) return;

    ctx.save();

    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash([]);

    ctx.moveTo(pointsArray[0].x, pointsArray[0].y);

    for (let i = 1; i < pointsArray.length; i++) {
        ctx.lineTo(pointsArray[i].x, pointsArray[i].y);
    }

    ctx.stroke();
    ctx.restore();
}

// INTERPOLAÇÃO

function interpolate(a, b, t) {
    return a + (b - a) * t;
}

function createCurve(p1, p2, type, intensity) {
    const result = [];

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;

    const length = Math.hypot(dx, dy) || 1;

    // VETOR PERPENDICULAR À LINHA
    const nx = -dy / length;
    const ny = dx / length;

    const amplitude = length * (intensity / 100);

    const samples = 100;

    for (let i = 0; i <= samples; i++) {
        const t = i / samples;

        let x;
        let y;

        if (type === "parabola") {
            const offset = 4 * t * (1 - t) * amplitude;

            x = interpolate(p1.x, p2.x, t) + nx * offset;
            y = interpolate(p1.y, p2.y, t) + ny * offset;
        }

        else if (type === "cubic") {
            const offset = Math.sin(2 * Math.PI * t) * amplitude;

            x = interpolate(p1.x, p2.x, t) + nx * offset;
            y = interpolate(p1.y, p2.y, t) + ny * offset;
        }

        else if (type === "bezier") {
            const control1 = {
                x: p1.x + dx * 0.25 + nx * amplitude,
                y: p1.y + dy * 0.25 + ny * amplitude
            };

            const control2 = {
                x: p1.x + dx * 0.75 + nx * amplitude,
                y: p1.y + dy * 0.75 + ny * amplitude
            };

            const u = 1 - t;

            x =
                u ** 3 * p1.x +
                3 * u ** 2 * t * control1.x +
                3 * u * t ** 2 * control2.x +
                t ** 3 * p2.x;

            y =
                u ** 3 * p1.y +
                3 * u ** 2 * t * control1.y +
                3 * u * t ** 2 * control2.y +
                t ** 3 * p2.y;
        }

        else if (type === "exponential") {
            const k = 1 + intensity / 12;

            const factor =
                (Math.exp(k * t) - 1) /
                (Math.exp(k) - 1);

            x = interpolate(p1.x, p2.x, t);
            y = interpolate(p1.y, p2.y, factor);
        }

        else if (type === "logarithmic") {
            const k = 1 + intensity / 12;

            const factor =
                Math.log(1 + k * t) /
                Math.log(1 + k);

            x = interpolate(p1.x, p2.x, t);
            y = interpolate(p1.y, p2.y, factor);
        }

        else if (type === "sine") {
            const offset = Math.sin(2 * Math.PI * t) * amplitude;

            x = interpolate(p1.x, p2.x, t) + nx * offset;
            y = interpolate(p1.y, p2.y, t) + ny * offset;
        }

        result.push({ x, y });
    }

    return result;
}

// SPLINE CATMULL-ROM

function createSpline(selectedPoints, intensity) {
    const result = [];

    const tension = Math.max(0.1, 1 - intensity / 125);

    for (let i = 0; i < selectedPoints.length - 1; i++) {
        const p0 = selectedPoints[Math.max(0, i - 1)];
        const p1 = selectedPoints[i];
        const p2 = selectedPoints[i + 1];
        const p3 = selectedPoints[
            Math.min(selectedPoints.length - 1, i + 2)
        ];

        const samples = 35;

        for (let j = 0; j < samples; j++) {
            const t = j / samples;
            const t2 = t * t;
            const t3 = t2 * t;

            const calculate = (a, b, c, d) => {
                return 0.5 * (
                    (2 * b) +
                    (-a + c) * tension * t +
                    (2 * a - 5 * b + 4 * c - d) * tension * t2 +
                    (-a + 3 * b - 3 * c + d) * tension * t3
                );
            };

            result.push({
                x: calculate(p0.x, p1.x, p2.x, p3.x),
                y: calculate(p0.y, p1.y, p2.y, p3.y)
            });
        }
    }

    result.push(selectedPoints[selectedPoints.length - 1]);

    return result;
}

// GERAR A TRAJETÓRIA

function getTrajectoryCoordinates(trajectory) {
    const selectedPoints = trajectory.pointIds
        .map(id => points.find(point => point.id === id))
        .filter(Boolean);

    if (selectedPoints.length < 2) return [];

    const converted = selectedPoints.map(point => ({
        x: point.x,
        y: point.y
    }));

    const type = trajectory.type;
    const intensity = trajectory.intensity;

    // RETA

    if (type === "straight") {
        return converted;
    }

    // DEGRAU

    if (type === "step") {
        const result = [converted[0]];

        for (let i = 1; i < converted.length; i++) {
            const previous = converted[i - 1];
            const current = converted[i];

            result.push({
                x: current.x,
                y: previous.y
            });

            result.push(current);
        }

        return result;
    }

    // SPLINE

    if (type === "spline") {
        if (converted.length < 3) {
            return createCurve(
                converted[0],
                converted[1],
                "bezier",
                intensity
            );
        }

        return createSpline(converted, intensity);
    }

    // OUTRAS CURVAS: APLICA UMA CURVA ENTRE CADA PAR

    let result = [];

    for (let i = 0; i < converted.length - 1; i++) {
        const curve = createCurve(
            converted[i],
            converted[i + 1],
            type,
            intensity
        );

        if (i > 0) curve.shift();

        result.push(...curve);
    }

    return result;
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

    const margin = {
        left: 45,
        right: 22,
        top: 22,
        bottom: 42
    };

    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;

    const scale = Number(scaleSelect.value);

    // COORDENADAS DE TODOS OS PONTOS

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

    // MANTER PROPORÇÃO IGUAL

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

    const originX = margin.left + (0 - rangeX.min) * unitSize;
    const originY = margin.top + (rangeY.max - 0) * unitSize;

    function toCanvasX(x) {
        return margin.left + (x - rangeX.min) * unitSize;
    }

    function toCanvasY(y) {
        return margin.top + (rangeY.max - y) * unitSize;
    }

    ctx.fillStyle = "#fdfdff";
    ctx.fillRect(0, 0, width, height);

    // GRADE

    ctx.save();

    ctx.strokeStyle = "#e8eaf2";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);

    const startX = Math.ceil(rangeX.min / scale);
    const endX = Math.floor(rangeX.max / scale);

    const startY = Math.ceil(rangeY.min / scale);
    const endY = Math.floor(rangeY.max / scale);

    for (let i = startX; i <= endX; i++) {
        const value = Number((i * scale).toFixed(6));

        if (Math.abs(value) < 0.000001) continue;

        const x = toCanvasX(value);

        ctx.beginPath();
        ctx.moveTo(x, margin.top);
        ctx.lineTo(x, height - margin.bottom);
        ctx.stroke();
    }

    for (let i = startY; i <= endY; i++) {
        const value = Number((i * scale).toFixed(6));

        if (Math.abs(value) < 0.000001) continue;

        const y = toCanvasY(value);

        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(width - margin.right, y);
        ctx.stroke();
    }

    ctx.restore();

    // EIXOS

    ctx.save();

    ctx.strokeStyle = "#525a72";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([]);

    if (originY >= margin.top && originY <= height - margin.bottom) {
        ctx.beginPath();
        ctx.moveTo(margin.left, originY);
        ctx.lineTo(width - margin.right, originY);
        ctx.stroke();
    }

    if (originX >= margin.left && originX <= width - margin.right) {
        ctx.beginPath();
        ctx.moveTo(originX, margin.top);
        ctx.lineTo(originX, height - margin.bottom);
        ctx.stroke();
    }

    ctx.restore();

    // NÚMEROS DOS EIXOS

    const labelEvery = Math.max(
        1,
        Math.ceil(32 / (unitSize * scale))
    );

    ctx.fillStyle = "#858ba0";
    ctx.font = "10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    for (let i = startX; i <= endX; i++) {
        const value = Number((i * scale).toFixed(6));

        if (Math.abs(value) < 0.000001) continue;

        const x = toCanvasX(value);

        if (originY >= margin.top && originY <= height - margin.bottom) {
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

    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let i = startY; i <= endY; i++) {
        const value = Number((i * scale).toFixed(6));

        if (Math.abs(value) < 0.000001) continue;

        const y = toCanvasY(value);

        if (originX >= margin.left && originX <= width - margin.right) {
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

    // ORIGEM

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

    // CONVERTER TRAJETÓRIAS PARA O CANVAS

    function convertTrajectory(trajectory) {
        return getTrajectoryCoordinates(trajectory).map(point => ({
            x: toCanvasX(point.x),
            y: toCanvasY(point.y)
        }));
    }

    // DESENHAR TRAJETÓRIAS ANTES DOS PONTOS

    ctx.save();

    ctx.beginPath();
    ctx.rect(
        margin.left,
        margin.top,
        plotWidth,
        plotHeight
    );
    ctx.clip();

    trajectories.forEach(trajectory => {
        const path = convertTrajectory(trajectory);
        drawPath(path, trajectory.color);
    });

    ctx.restore();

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

        // PROJEÇÕES PONTILHADAS

        ctx.save();

        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, originY);
        ctx.stroke();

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

        // LETRA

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

// BOTÃO ADICIONAR PONTO

addPointBtn.addEventListener("click", () => {
    addPoint(0, 0);
});

// BOTÃO ADICIONAR TRAJETÓRIA

addTrajectoryBtn.addEventListener("click", addTrajectory);

// LIMPAR TODOS OS PONTOS

clearBtn.addEventListener("click", () => {
    points = [];
    trajectories = [];

    renderPoints();
    renderTrajectoryPointOptions();
    renderTrajectories();
    drawGraph();

    showFeedback("Todos os pontos e trajetórias foram removidos.", "success");
});

// ALTERAR ESCALA

scaleSelect.addEventListener("change", drawGraph);

// ADICIONAR PONTO CLICANDO NO GRÁFICO

canvas.addEventListener("click", event => {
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

    const roundedX = Math.round(x / scale) * scale;
    const roundedY = Math.round(y / scale) * scale;

    addPoint(
        Number(roundedX.toFixed(6)),
        Number(roundedY.toFixed(6))
    );
});

// REDIMENSIONAMENTO

const resizeObserver = new ResizeObserver(() => {
    drawGraph();
});

resizeObserver.observe(canvas);

// INICIALIZAÇÃO

renderPoints();
renderTrajectoryPointOptions();
renderTrajectories();
updateCurveOptions();
drawGraph();
