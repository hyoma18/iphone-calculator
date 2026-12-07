const display = document.querySelector("#display");
const buttons = document.querySelector("#buttons");
const scientificButtons = document.querySelector("#scientific-buttons");
const calculator = document.querySelector(".calculator");
const scienceToggle = document.querySelector("#science-toggle");
const angleToggle = document.querySelector("#angle-toggle");

let current = "0";
let storedValue = null;
let pendingOperator = null;
let waitingForOperand = false;
let justCalculated = false;
let angleMode = "DEG";

const format = (value) => {
  if (!Number.isFinite(value)) return "Error";
  return String(Number(value.toPrecision(11)));
};

function render() {
  display.textContent = current;
  display.style.fontSize = current.length > 9
    ? `clamp(34px, ${Math.max(8, 17 - current.length * 0.45)}vw, 62px)`
    : "";
  buttons.querySelectorAll('[data-action="operator"]').forEach((button) => {
    button.classList.toggle(
      "selected",
      button.dataset.value === pendingOperator && waitingForOperand
    );
  });
}

function reset() {
  current = "0";
  storedValue = null;
  pendingOperator = null;
  waitingForOperand = false;
  justCalculated = false;
  render();
}

function inputDigit(digit) {
  if (current === "Error") reset();
  if (waitingForOperand || justCalculated) {
    current = digit;
    waitingForOperand = false;
    justCalculated = false;
  } else if (current === "0") {
    current = digit;
  } else if (current.replace("-", "").replace(".", "").length < 12) {
    current += digit;
  }
  render();
}

function inputDecimal() {
  if (current === "Error") reset();
  if (waitingForOperand || justCalculated) {
    current = "0.";
    waitingForOperand = false;
    justCalculated = false;
  } else if (!current.includes(".")) {
    current += ".";
  }
  render();
}

function calculate(a, b, operator) {
  switch (operator) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": return b === 0 ? null : a / b;
    case "^": return a ** b;
    default: return b;
  }
}

function chooseOperator(nextOperator) {
  if (current === "Error") return;
  const input = Number(current);

  if (pendingOperator && !waitingForOperand) {
    const result = calculate(storedValue, input, pendingOperator);
    if (result === null || !Number.isFinite(result)) {
      current = "Error";
      storedValue = null;
      pendingOperator = null;
      waitingForOperand = true;
      render();
      return;
    }
    current = format(result);
    storedValue = result;
  } else {
    storedValue = input;
  }

  pendingOperator = nextOperator;
  waitingForOperand = true;
  justCalculated = false;
  render();
}

function equals() {
  if (!pendingOperator || waitingForOperand || current === "Error") return;
  const result = calculate(storedValue, Number(current), pendingOperator);
  current = result === null || !Number.isFinite(result) ? "Error" : format(result);
  storedValue = null;
  pendingOperator = null;
  waitingForOperand = true;
  justCalculated = true;
  render();
}

function toggleSign() {
  if (current === "Error" || Number(current) === 0) return;
  current = current.startsWith("-") ? current.slice(1) : `-${current}`;
  render();
}

function percent() {
  if (current === "Error") return;
  current = format(Number(current) / 100);
  waitingForOperand = false;
  justCalculated = false;
  render();
}

function backspace() {
  if (current === "Error" || waitingForOperand || justCalculated) {
    current = "0";
    waitingForOperand = false;
    justCalculated = false;
  } else {
    current = current.length <= 1 || (current.length === 2 && current.startsWith("-"))
      ? "0"
      : current.slice(0, -1);
  }
  render();
}

function applyUnary(name) {
  if (current === "Error") return;
  const value = Number(current);
  const radians = angleMode === "DEG" ? value * Math.PI / 180 : value;
  let result;

  switch (name) {
    case "sin": result = Math.sin(radians); break;
    case "cos": result = Math.cos(radians); break;
    case "tan": result = Math.abs(Math.cos(radians)) < 1e-12 ? NaN : Math.tan(radians); break;
    case "asin":
      result = Math.asin(value);
      if (angleMode === "DEG") result *= 180 / Math.PI;
      break;
    case "acos":
      result = Math.acos(value);
      if (angleMode === "DEG") result *= 180 / Math.PI;
      break;
    case "atan":
      result = Math.atan(value);
      if (angleMode === "DEG") result *= 180 / Math.PI;
      break;
    case "sqrt": result = Math.sqrt(value); break;
    case "square": result = value ** 2; break;
    case "ln": result = Math.log(value); break;
    case "log": result = Math.log10(value); break;
    case "exp": result = Math.exp(value); break;
    case "tenpow": result = 10 ** value; break;
    case "reciprocal": result = value === 0 ? NaN : 1 / value; break;
    default: return;
  }

  current = Number.isFinite(result) ? format(result) : "Error";
  waitingForOperand = true;
  justCalculated = true;
  render();
}

function insertConstant(name) {
  const value = name === "pi" ? Math.PI : Math.E;
  current = format(value);
  waitingForOperand = false;
  justCalculated = true;
  render();
}

function handleAction(action, value) {
  switch (action) {
    case "digit": inputDigit(value); break;
    case "decimal": inputDecimal(); break;
    case "operator": chooseOperator(value); break;
    case "equals": equals(); break;
    case "clear": reset(); break;
    case "sign": toggleSign(); break;
    case "percent": percent(); break;
    case "unary": applyUnary(value); break;
    case "constant": insertConstant(value); break;
  }
}

function handleButtonClick(event) {
  const button = event.target.closest("button");
  if (!button) return;
  handleAction(button.dataset.action, button.dataset.value);
}

buttons.addEventListener("click", handleButtonClick);
scientificButtons.addEventListener("click", handleButtonClick);

scienceToggle.addEventListener("click", () => {
  const isOpen = !scientificButtons.hidden;
  scientificButtons.hidden = isOpen;
  calculator.classList.toggle("science-mode", !isOpen);
  scienceToggle.setAttribute("aria-expanded", String(!isOpen));
  scienceToggle.textContent = isOpen ? "関数電卓" : "通常電卓";
});

angleToggle.addEventListener("click", () => {
  angleMode = angleMode === "DEG" ? "RAD" : "DEG";
  angleToggle.textContent = angleMode;
});

document.addEventListener("keydown", (event) => {
  if (/^[0-9]$/.test(event.key)) return inputDigit(event.key);
  if (event.key === ".") return inputDecimal();
  if (["+", "-", "*", "/", "^"].includes(event.key)) return chooseOperator(event.key);
  if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    return equals();
  }
  if (event.key === "Escape") return reset();
  if (event.key === "Backspace") return backspace();
  if (event.key === "%") return percent();
});

render();