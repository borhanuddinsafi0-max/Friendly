export function createGamesModule() {
  const icons={X:"✿",O:"♡"};
  let mode="tictactoe",board=Array(9).fill(""),turn="X",winner="",rpsResult="",rpsScore={you:0,friend:0},four=Array(42).fill("");
  const winLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const tttWinner=()=>{for(const [a,b,c] of winLines)if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a];return board.every(Boolean)?"draw":"";};
  const fourWinner=(idx)=>{const p=four[idx];if(!p)return "";const row=Math.floor(idx/7),col=idx%7;for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){let count=1;for(const sign of [-1,1]){let r=row+dr*sign,c=col+dc*sign;while(r>=0&&r<6&&c>=0&&c<7&&four[r*7+c]===p){count++;r+=dr*sign;c+=dc*sign;}}if(count>=4)return p;}return four.every(Boolean)?"draw":"";};
  function render(target){
    target.innerHTML=`<div class="game-hub"><div class="game-tabs"><button data-game="tictactoe" class="${mode==="tictactoe"?"active":""}">Tic-Tac-Toe</button><button data-game="rps" class="${mode==="rps"?"active":""}">Rock Paper Scissors</button><button data-game="connect4" class="${mode==="connect4"?"active":""}">Connect Four</button></div><div id="game-stage"></div></div>`;
    target.querySelectorAll("[data-game]").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.game;render(target);}));
    drawStage(target.querySelector("#game-stage"));
  }
  function drawStage(stage){
    if(mode==="tictactoe"){
      const result=winner?winner==="draw"?"It's a draw!":(icons[winner]+" wins!"):("Turn: "+icons[turn]);
      stage.innerHTML=`<div class="game-card"><p class="eyebrow">TWO PLAYERS · SAME DEVICE</p><h3>Tic-Tac-Toe</h3><p class="game-status">${result}</p><div class="ttt-grid">${board.map((v,i)=>`<button data-cell="${i}" aria-label="Cell ${i+1}">${v?icons[v]:"＋"}</button>`).join("")}</div><button class="primary-btn compact" id="reset-game">New round</button></div>`;
      stage.querySelectorAll("[data-cell]").forEach(b=>b.addEventListener("click",()=>{const i=Number(b.dataset.cell);if(board[i]||winner)return;board[i]=turn;winner=tttWinner();turn=turn==="X"?"O":"X";drawStage(stage);}));
    } else if(mode==="rps"){
      stage.innerHTML=`<div class="game-card"><p class="eyebrow">QUICK MATCH · VS FRIENDLY BOT</p><h3>Rock Paper Scissors</h3><p class="game-status">${rpsResult||"Choose your move!"}</p><div class="rps-actions"><button data-move="rock">✊<small>Rock</small></button><button data-move="paper">✋<small>Paper</small></button><button data-move="scissors">✌️<small>Scissors</small></button></div><p class="game-score">You ${rpsScore.you} · Friendly Bot ${rpsScore.friend}</p><button class="soft-btn" id="reset-rps">Reset score</button></div>`;
      stage.querySelectorAll("[data-move]").forEach(b=>b.addEventListener("click",()=>{const you=b.dataset.move,opts=["rock","paper","scissors"],bot=opts[Math.floor(Math.random()*3)];const win=you===bot?0:((you==="rock"&&bot==="scissors")||(you==="paper"&&bot==="rock")||(you==="scissors"&&bot==="paper")?1:-1);if(win===1)rpsScore.you++;if(win===-1)rpsScore.friend++;rpsResult=you===bot?`Tie! Both chose ${you}.`:win===1?`You win! ${you} beats ${bot}.`:`Friendly Bot wins! ${bot} beats ${you}.`;drawStage(stage);}));
    } else {
      stage.innerHTML=`<div class="game-card"><p class="eyebrow">TWO PLAYERS · SAME DEVICE</p><h3>Connect Four</h3><p class="game-status">${winner?winner==="draw"?"It's a draw!":icons[winner]+" wins!": "Drop a piece · "+icons[turn]+"'s turn"}</p><div class="connect-grid">${Array.from({length:6},(_,r)=>Array.from({length:7},(_,c)=>{const v=four[r*7+c];return `<button data-col="${c}" data-row="${r}" aria-label="Row ${r+1}, column ${c+1}">${v?icons[v]:""}</button>`;}).join("")).join("")}</div><button class="primary-btn compact" id="reset-four">New round</button></div>`;
      stage.querySelectorAll("[data-col]").forEach(b=>b.addEventListener("click",()=>{if(winner)return;const c=Number(b.dataset.col);for(let r=5;r>=0;r--){const i=r*7+c;if(!four[i]){four[i]=turn;winner=fourWinner(i);turn=turn==="X"?"O":"X";drawStage(stage);break;}}}));
    }
    stage.querySelector("#reset-game")?.addEventListener("click",()=>{board=Array(9).fill("");turn="X";winner="";drawStage(stage);});
    stage.querySelector("#reset-rps")?.addEventListener("click",()=>{rpsScore={you:0,friend:0};rpsResult="Score reset.";drawStage(stage);});
    stage.querySelector("#reset-four")?.addEventListener("click",()=>{four=Array(42).fill("");turn="X";winner="";drawStage(stage);});
  }
  return {render};
}