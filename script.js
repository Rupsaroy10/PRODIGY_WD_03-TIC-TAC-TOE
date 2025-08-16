const home = document.getElementById('home');
const setup = document.getElementById('setup');
const game = document.getElementById('game');

const pvpBtn = document.getElementById('pvpBtn');
const pvcBtn = document.getElementById('pvcBtn');
const setupForm = document.getElementById('setupForm');
const backHome = document.getElementById('backHome');

const player1Input = document.getElementById('player1');
const player2Input = document.getElementById('player2');
const player2Row = document.getElementById('player2Row');

const nameX = document.getElementById('nameX');
const nameO = document.getElementById('nameO');
const labelX = document.getElementById('labelX');
const labelO = document.getElementById('labelO');

const boardEl = document.getElementById('board');
const cells = Array.from(document.querySelectorAll('.cell'));
const winLine = document.getElementById('winLine');
const winLineSvg = document.getElementById('winLineSvg');

const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const drawsEl = document.getElementById('draws');

const restartRoundBtn = document.getElementById('restartRound');
const resetScoresBtn = document.getElementById('resetScores');
const backToHomeBtn = document.getElementById('backToHome');
const messageEl = document.getElementById('message');

let mode = 'PVP'; 
let board = Array(9).fill(null); 
let current = 'X';
let players = { X: 'Player X', O: 'Player O' };
let scores = { X: 0, O: 0, D: 0 };
let gameOver = false;
let aiThinking = false;


const wins = [
  [0,1,2],[3,4,5],[6,7,8], 
  [0,3,6],[1,4,7],[2,5,8], 
  [0,4,8],[2,4,6]          
];

function showScreen(s){
  [home,setup,game].forEach(x => x.classList.remove('active'));
  s.classList.add('active');
}

function pickMode(m){
  mode = m;
  player2Row.style.display = (m === 'PVC')? 'none' : 'flex';
  player1Input.value = '';
  player2Input.value = '';
  showScreen(setup);
}

pvpBtn.addEventListener('click', ()=> pickMode('PVP'));
pvcBtn.addEventListener('click', ()=> pickMode('PVC'));
backHome.addEventListener('click', ()=> showScreen(home));

setupForm.addEventListener('submit', (e)=>{
  e.preventDefault();
  players.X = player1Input.value.trim() || (mode==='PVC' ? 'You' : 'Player 1');
  players.O = player2Input.value.trim() || (mode==='PVC' ? 'Computer' : 'Player 2');
  labelX.textContent = players.X;
  labelO.textContent = players.O;
  nameX.querySelector('.pname').textContent = players.X;
  nameO.querySelector('.pname').textContent = players.O;
  loadScores();
  resetBoard();
  showScreen(game);
});

function renderBoard(){
  cells.forEach((cell, idx) => {
    cell.textContent = board[idx] || '';
    cell.classList.toggle('disabled', Boolean(board[idx]) || gameOver);
    cell.classList.remove('win');
  });
  
  nameX.classList.toggle('active-turn', current === 'X');
  nameO.classList.toggle('active-turn', current === 'O');
}

function disableWinLine(){
  winLine.setAttribute('stroke-opacity', 0);
}

function drawWinLine(combo){
 
  const size = 300;
  const gap = 8; 
  const padding = 12; 
  
  const pos = idx => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
   
    const cellSize = (size) / 3;
    const cx = (col + 0.5) * cellSize;
    const cy = (row + 0.5) * cellSize;
    return [cx, cy];
  };

  const [a,b,c] = combo;
  const [x1,y1] = pos(a);
  const [x3,y3] = pos(c);

  winLine.setAttribute('x1', x1);
  winLine.setAttribute('y1', y1);
  winLine.setAttribute('x2', x3);
  winLine.setAttribute('y2', y3);

  setTimeout(()=> winLine.setAttribute('stroke-opacity', 1), 40);
}

function checkWinner(b){
  for(let combo of wins){
    const [a,b1,c] = combo;
    if (b[a] && b[a] === b[b1] && b[a] === b[c]) return { winner: b[a], combo };
  }
  if (!b.includes(null)) return { winner: 'D', combo: null };
  return { winner: null, combo: null };
}


async function makeMove(idx){
  if (gameOver || board[idx] || aiThinking) return;
  board[idx] = current;
  renderBoard();
  const res = checkWinner(board);
  if (res.winner){
    endGame(res);
    return;
  }
  current = current === 'X' ? 'O' : 'X';
  renderBoard();

 
  if (!gameOver && mode === 'PVC' && current === 'O'){
    aiThinking = true;
    messageEl.textContent = `${players.O} is thinking...`;

    await new Promise(r => setTimeout(r, 350 + Math.random()*300));
    const aiIndex = bestMove(board);
    aiThinking = false;
    messageEl.textContent = '';
    makeMove(aiIndex);
  }
}

function endGame({winner, combo}){
  gameOver = true;
  if (winner === 'D'){
    scores.D += 1;
    drawsEl.textContent = scores.D;
    messageEl.textContent = "It's a draw!";
    saveScores();
    return;
  }

  combo.forEach(i => cells[i].classList.add('win'));
  
  drawWinLine(combo);
  
  scores[winner] = (scores[winner] || 0) + 1;
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  messageEl.textContent = `${players[winner]} wins!`;
  saveScores();
}

function resetBoard(){
  board = Array(9).fill(null);
  current = 'X';
  gameOver = false;
  disableWinLine();
  messageEl.textContent = '';
  renderBoard();
}


function loadScores(){
  const saved = JSON.parse(localStorage.getItem('ttt_scores') || '{}');
  scores.X = saved.X || 0;
  scores.O = saved.O || 0;
  scores.D = saved.D || 0;
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  drawsEl.textContent = scores.D;
}

function saveScores(){
  localStorage.setItem('ttt_scores', JSON.stringify(scores));
}


restartRoundBtn.addEventListener('click', ()=>{
  resetBoard();
});
resetScoresBtn.addEventListener('click', ()=>{
  if (!confirm('Reset scores?')) return;
  scores = { X: 0, O: 0, D: 0 };
  saveScores();
  loadScores();
  resetBoard();
});
backToHomeBtn.addEventListener('click', ()=>{
  showScreen(home);
});


cells.forEach(cell => {
  cell.addEventListener('click', ()=> {
    const idx = Number(cell.dataset.index);
    makeMove(idx);
  });
});


function bestMove(b){
  
  for (let i=0;i<9;i++){
    if (!b[i]){
      b[i]='O';
      if (checkWinner(b).winner === 'O'){ b[i]=null; return i; }
      b[i]=null;
    }
  }
  for (let i=0;i<9;i++){
    if (!b[i]){
      b[i]='X';
      if (checkWinner(b).winner === 'X'){ b[i]=null; return i; }
      b[i]=null;
    }
  }
  // otherwise minimax
  const {index} = minimax(b, 'O');
  return index;
}

function minimax(boardState, player){
  const avail = boardState.map((v,i)=> v ? null : i).filter(x=> x!==null);
  const result = checkWinner(boardState);
  if (result.winner === 'X') return {score: -10};
  if (result.winner === 'O') return {score: 10};
  if (result.winner === 'D') return {score: 0};

  const moves = [];

  for (let i=0;i<9;i++){
    if (!boardState[i]){
      const move = {};
      move.index = i;
      boardState[i] = player;
      const next = minimax(boardState, player === 'O' ? 'X' : 'O');
      move.score = next.score;
      boardState[i] = null;
      moves.push(move);
    }
  }

  
  let bestMove;
  if (player === 'O'){
    let bestScore = -Infinity;
    for (const m of moves) if (m.score > bestScore){ bestScore = m.score; bestMove = m; }
  } else {
    let bestScore = Infinity;
    for (const m of moves) if (m.score < bestScore){ bestScore = m.score; bestMove = m; }
  }
  return bestMove;
}

(function init(){
  loadScores();
  renderBoard();
  disableWinLine();
})();
