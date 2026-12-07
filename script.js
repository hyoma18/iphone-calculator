const display = document.querySelector("#display");
const buttons = document.querySelector("#buttons");

let current = "0";
let storedValue = null;
let pendingOperator = null;
let waitingForOperand = false;
let justCalculated = false;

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
    default: return b;
  }
}

function chooseOperator(nextOperator) {
  if (current === "Error") return;
  const input = Number(current);

  if (pendingOperator && !waitingForOperand) {
    const result = calculate(storedValue, input, pendingOperator);
    if (result === null) {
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
  current = result === null ? "Error" : format(result);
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

function handleAction(action, value) {
  switch (action) {
    case "digit": inputDigit(value); break;
    case "decimal": inputDecimal(); break;
    case "operator": chooseOperator(value); break;
    case "equals": equals(); break;
    case "clear": reset(); break;
    case "sign": toggleSign(); break;
    case "percent": percent(); break;
  }
}

buttons.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  handleAction(button.dataset.action, button.dataset.value);
});

document.addEventListener("keydown", (event) => {
  if (/^[0-9]$/.test(event.key)) return inputDigit(event.key);
  if (event.key === ".") return inputDecimal();
  if (["+", "-", "*", "/"].includes(event.key)) return chooseOperator(event.key);
  if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    return equals();
  }
  if (event.key === "Escape") return reset();
  if (event.key === "Backspace") return backspace();
  if (event.key === "%") return percent();
});

render();