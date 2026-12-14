const display = document.querySelector("#display");
const buttons = document.querySelector("#buttons");
const taxButtons = document.querySelector(".tax-buttons");
const scientificButtons = document.querySelector("#scientific-buttons");
const calculator = document.querySelector(".calculator");
const scienceToggle = document.querySelector("#science-toggle");
const angleToggle = document.querySelector("#angle-toggle");
const taxRateSelect = document.querySelector("#tax-rate");

let expression = "0";
let justCalculated = false;
let angleMode = "DEG";

const format = (value) => {
  if (!Number.isFinite(value)) throw new Error("計算できません");
  return String(Number(value.toPrecision(11)));
};

function render(cursor = expression.length) {
  display.value = expression;
  display.style.fontSize = "";
  const position = Math.max(0, Math.min(cursor, expression.length));
  display.setSelectionRange(position, position);
}

function reset() {
  expression = "0";
  justCalculated = false;
  render();
}

function endsWithValue() {
  return /[0-9)e%]$/.test(expression) || expression.endsWith('pi');
}

function appendDigit(digit) {
  if (justCalculated) {
    expression = digit;
    justCalculated = false;
  } else if (expression === "0") {
    expression = digit;
  } else if (expression.length < 48) {
    expression += digit;
  }
  render();
}

function appendDecimal() {
  if (justCalculated) {
    expression = "0.";
    justCalculated = false;
  } else {
    const lastNumber = expression.match(/[0-9.]+$/)?.[0] ?? "";
    if (!lastNumber.includes(".")) expression += lastNumber ? "." : "0.";
  }
  render();
}

function appendOperator(operator) {
  if (justCalculated) justCalculated = false;
  if (/[+*/^\-]$/.test(expression)) {
    expression = expression.slice(0, -1) + operator;
  } else if (expression === "0" && operator === "-") {
    expression = "-";
  } else {
    expression += operator;
  }
  render();
}

function appendFunction(name) {
  if (justCalculated || expression === "0") {
    expression = "";
    justCalculated = false;
  } else if (endsWithValue()) {
    expression += "*";
  }
  expression += name + "(";
  render();
}

function appendConstant(name) {
  if (justCalculated || expression === "0") {
    expression = name;
    justCalculated = false;
  } else {
    if (endsWithValue()) expression += "*";
    expression += name;
  }
  render();
}

function appendParenthesis(paren) {
  if (paren === "(") {
    if (justCalculated || expression === "0") {
      expression = "(";
      justCalculated = false;
    } else {
      if (endsWithValue()) expression += "*";
      expression += "(";
    }
  } else {
    const opens = (expression.match(/\(/g) || []).length;
    const closes = (expression.match(/\)/g) || []).length;
    if (opens > closes && endsWithValue()) expression += ")";
  }
  render();
}

function appendPostfix(value) {
  if (endsWithValue()) {
    expression += value;
    justCalculated = false;
  }
  render();
}

function toggleSign() {
  if (justCalculated) {
    expression = expression.startsWith("-") ? expression.slice(1) : "-(" + expression + ")";
    justCalculated = false;
  } else if (expression === "0") {
    expression = "-";
  } else if (/^-?\d*\.?\d+$/.test(expression)) {
    expression = expression.startsWith("-") ? expression.slice(1) : "-" + expression;
  } else {
    expression = "-(" + expression + ")";
  }
  render();
}

function percent() {
  if (endsWithValue()) {
    expression += "%";
    justCalculated = false;
  }
  render();
}

function backspace() {
  if (justCalculated || expression === "Error") {
    reset();
    return;
  }
  const start = display.selectionStart ?? expression.length;
  const end = display.selectionEnd ?? start;
  if (start !== end) {
    expression = expression.slice(0, start) + expression.slice(end);
    render(start);
  } else if (start > 0) {
    expression = expression.slice(0, start - 1) + expression.slice(start);
    render(start - 1);
  } else {
    render(0);
  }
}

function tokenize(source) {
  const tokens = [];
  const pattern = /\s*([0-9]+(?:\.[0-9]*)?|\.[0-9]+|asin|acos|atan|sin|cos|tan|sqrt|tenpow|log|ln|exp|inv|pi|e|[()+\-*/^%])\s*/gy;
  let position = 0;
  while (position < source.length) {
    pattern.lastIndex = position;
    const match = pattern.exec(source);
    if (!match) throw new Error("式を確認してください");
    tokens.push(match[1]);
    position = pattern.lastIndex;
  }
  return tokens;
}

function evaluate(source) {
  const tokens = tokenize(source);
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];

  function parseExpression() {
    let value = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = take();
      const right = parseTerm();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }

  function startsPrimary(token) {
    return token !== undefined &&
      (token === "(" || token === "pi" || token === "e" ||
       /^[0-9.]/.test(token) ||
       ["sin","cos","tan","asin","acos","atan","sqrt","ln","log","exp","tenpow","inv"].includes(token));
  }

  function parseTerm() {
    let value = parseUnary();
    while (true) {
      const token = peek();
      if (token === "*" || token === "/") {
        const op = take();
        const right = parseUnary();
        if (op === "/" && right === 0) throw new Error("0では割れません");
        value = op === "*" ? value * right : value / right;
      } else if (startsPrimary(token)) {
        value *= parseUnary();
      } else {
        break;
      }
    }
    return value;
  }

  function parseUnary() {
    if (peek() === "+") { take(); return parseUnary(); }
    if (peek() === "-") { take(); return -parseUnary(); }
    return parsePower();
  }

  function parsePower() {
    let value = parsePrimary();
    if (peek() === "^") {
      take();
      value = value ** parseUnary();
    }
    while (peek() === "%") {
      take();
      value /= 100;
    }
    return value;
  }

  function parsePrimary() {
    const token = take();
    if (token === undefined) throw new Error("式が途中で終わっています");

    if (token === "(") {
      const value = parseExpression();
      if (take() !== ")") throw new Error("カッコが閉じていません");
      return value;
    }

    if (/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(token)) return Number(token);
    if (token === "pi") return Math.PI;
    if (token === "e") return Math.E;

    const functions = ["sin","cos","tan","asin","acos","atan","sqrt","ln","log","exp","tenpow","inv"];
    if (functions.includes(token)) {
      if (take() !== "(") throw new Error(token + " の後に ( が必要です");
      const input = parseExpression();
      if (take() !== ")") throw new Error("関数のカッコが閉じていません");
      const angle = angleMode === "DEG" ? input * Math.PI / 180 : input;
      switch (token) {
        case "sin": return Math.sin(angle);
        case "cos": return Math.cos(angle);
        case "tan":
          if (Math.abs(Math.cos(angle)) < 1e-12) throw new Error("この角度の tan は定義されません");
          return Math.tan(angle);
        case "asin": {
          const result = Math.asin(input);
          return angleMode === "DEG" ? result * 180 / Math.PI : result;
        }
        case "acos": {
          const result = Math.acos(input);
          return angleMode === "DEG" ? result * 180 / Math.PI : result;
        }
        case "atan": {
          const result = Math.atan(input);
          return angleMode === "DEG" ? result * 180 / Math.PI : result;
        }
        case "sqrt": return Math.sqrt(input);
        case "ln": return Math.log(input);
        case "log": return Math.log10(input);
        case "exp": return Math.exp(input);
        case "tenpow": return 10 ** input;
        case "inv": return 1 / input;
      }
    }
    throw new Error("式を確認してください");
  }

  const result = parseExpression();
  if (index !== tokens.length) throw new Error("式を確認してください");
  if (!Number.isFinite(result)) throw new Error("計算できません");
  return result;
}

function calculateTax(included) {
  try {
    const amount = evaluate(expression);
    const rate = Number(taxRateSelect.value);
    const result = included ? amount * (1 + rate) : amount / (1 + rate);
    expression = format(result);
    justCalculated = true;
    render();
  } catch (error) {
    expression = error.message || "計算できません";
    justCalculated = true;
    render();
  }
}

function equals() {
  try {
    expression = format(evaluate(expression));
  } catch (error) {
    expression = error.message || "計算できません";
  }
  justCalculated = true;
  render();
}

function handleAction(action, value) {
  switch (action) {
    case "digit": appendDigit(value); break;
    case "decimal": appendDecimal(); break;
    case "operator": appendOperator(value); break;
    case "equals": equals(); break;
    case "clear": reset(); break;
    case "backspace": backspace(); break;
    case "tax-included": calculateTax(true); break;
    case "tax-excluded": calculateTax(false); break;
    case "sign": toggleSign(); break;
    case "percent": percent(); break;
    case "function": appendFunction(value); break;
    case "constant": appendConstant(value); break;
    case "paren": appendParenthesis(value); break;
    case "postfix": appendPostfix(value); break;
  }
}

function handleButtonClick(event) {
  const button = event.target.closest("button");
  if (!button) return;
  handleAction(button.dataset.action, button.dataset.value);
}

buttons.addEventListener("click", handleButtonClick);
taxButtons.addEventListener("click", handleButtonClick);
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
  if (/^[0-9]$/.test(event.key)) return appendDigit(event.key);
  if (event.key === ".") return appendDecimal();
  if (["+", "-", "*", "/", "^"].includes(event.key)) return appendOperator(event.key);
  if (event.key === "(" || event.key === ")") return appendParenthesis(event.key);
  if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    return equals();
  }
  if (event.key === "Escape") return reset();
  if (event.key === "Backspace") return backspace();
  if (event.key === "%") return percent();
});

render();