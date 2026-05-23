const display = document.querySelector("#display");
const statusLine = document.querySelector("#status");
const buttons = document.querySelectorAll("button");
const memeAudio = new Audio("assets/audio/stupid calc.mp3");
memeAudio.volume = 1;

let expression = "";
let resultShown = false;

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const value = button.dataset.value;
    const action = button.dataset.action;

    if (value) {
      handleInput(value);
      return;
    }

    if (action === "clear") clearCalculator();
    if (action === "backspace") backspace();
    if (action === "equals") calculate();
  });
});

document.addEventListener("keydown", (event) => {
  const key = event.key;

  if (/^[0-9]$/.test(key) || key === ".") {
    handleInput(key);
    return;
  }

  if (["+", "-", "*", "/"].includes(key)) {
    handleInput(key);
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
    return;
  }

  if (key === "Backspace") {
    backspace();
    return;
  }

  if (key === "Escape") clearCalculator();
});

function handleInput(value) {
  clearStatus();

  if (resultShown && !isOperator(value)) {
    expression = "";
  }

  if (isOperator(value)) {
    appendOperator(value);
  } else if (value === ".") {
    appendDecimal();
  } else {
    expression += value;
  }

  resultShown = false;
  updateDisplay();
}

function appendOperator(operator) {
  if (expression === "") {
    if (operator === "-") expression = "-";
    return;
  }

  const lastChar = expression.at(-1);
  const secondLastChar = expression.at(-2);

  if (isOperator(lastChar)) {
    if (operator === "-" && lastChar !== "-") {
      expression += operator;
      return;
    }

    if (lastChar === "-" && isOperator(secondLastChar)) {
      expression = expression.slice(0, -2) + operator;
      return;
    }

    expression = expression.slice(0, -1) + operator;
    return;
  }

  expression += operator;
}

function appendDecimal() {
  const currentNumber = getCurrentNumber();

  if (currentNumber.includes(".")) return;

  if (expression === "" || isOperator(expression.at(-1))) {
    expression += "0";
  }

  expression += ".";
}

function clearCalculator() {
  expression = "";
  resultShown = false;
  clearStatus();
  updateDisplay();
}

function backspace() {
  clearStatus();

  if (resultShown) {
    expression = "";
    resultShown = false;
  } else {
    expression = expression.slice(0, -1);
  }

  updateDisplay();
}

function calculate() {
  clearStatus();

  if (expression === "") return;

  const normalizedExpression = expression.replace(/\s/g, "");

  // Meme override: only this exact typed expression gets the joke answer.
  if (normalizedExpression === "10000-10000") {
    expression = "8";
    resultShown = true;
    updateDisplay();
    playMemeAudio();
    statusLine.textContent = "Money math checks out.";
    return;
  }

  try {
    const result = evaluateExpression(expression);

    if (!Number.isFinite(result)) {
      throw new Error("Invalid calculation");
    }

    expression = formatResult(result);
    resultShown = true;
    updateDisplay();
  } catch (error) {
    statusLine.textContent = "Enter a valid calculation.";
  }
}

function playMemeAudio() {
  memeAudio.currentTime = 0;

  memeAudio.play().catch(() => {
    // Browsers can block audio if the calculation was not started by user input.
  });
}

function updateDisplay() {
  display.textContent = expression === "" ? "0" : formatForDisplay(expression);
}

function clearStatus() {
  statusLine.textContent = "";
}

function formatForDisplay(value) {
  return value.replaceAll("*", "×").replaceAll("/", "÷").replaceAll("-", "−");
}

function isOperator(value) {
  return ["+", "-", "*", "/"].includes(value);
}

function getCurrentNumber() {
  const parts = expression.split(/[+\-*/]/);
  return parts.at(-1) || "";
}

// Parses basic arithmetic safely instead of running the expression as JavaScript.
function evaluateExpression(input) {
  const tokens = tokenize(input);
  const multiplied = collapseOperators(tokens, ["*", "/"]);
  const finished = collapseOperators(multiplied, ["+", "-"]);

  if (finished.length !== 1) {
    throw new Error("Could not finish calculation");
  }

  return finished[0];
}

function tokenize(input) {
  const tokens = [];
  let numberBuffer = "";

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const previousToken = tokens.at(-1);
    const unaryMinus = char === "-" && numberBuffer === "" && (tokens.length === 0 || isOperator(previousToken));

    if (/[0-9.]/.test(char) || unaryMinus) {
      numberBuffer += char;
      continue;
    }

    if (isOperator(char)) {
      pushNumber(tokens, numberBuffer);
      numberBuffer = "";
      tokens.push(char);
      continue;
    }

    throw new Error("Unsupported character");
  }

  pushNumber(tokens, numberBuffer);
  return tokens;
}

function pushNumber(tokens, value) {
  if (value === "" || value === "-") {
    throw new Error("Missing number");
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error("Invalid number");
  }

  tokens.push(number);
}

function collapseOperators(tokens, operators) {
  const collapsed = [];
  let index = 0;

  while (index < tokens.length) {
    const token = tokens[index];

    if (operators.includes(token)) {
      const left = collapsed.pop();
      const right = tokens[index + 1];

      if (typeof left !== "number" || typeof right !== "number") {
        throw new Error("Invalid operator placement");
      }

      collapsed.push(applyOperator(left, token, right));
      index += 2;
      continue;
    }

    collapsed.push(token);
    index += 1;
  }

  return collapsed;
}

function applyOperator(left, operator, right) {
  if (operator === "+") return left + right;
  if (operator === "-") return left - right;
  if (operator === "*") return left * right;
  if (operator === "/") return left / right;
  throw new Error("Unknown operator");
}

function formatResult(result) {
  return Number.isInteger(result) ? String(result) : String(Number(result.toFixed(10)));
}
