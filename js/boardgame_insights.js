// 库藏比例只统计在库本体；胜率只统计明确胜负的双人竞争局。
function buildBoardgameInsights(games, library, plays) {
  const facts = [];
  const add = (kind, value, title, detail) => facts.push({ kind, value, title, detail });
  const percent = (n, total) => `${Math.round(n / total * 100)}%`;
  const owned = games.filter(g => g.owned === 'owned' && String(g.extension) === '0');
  if (owned.length) {
    const unplayed = owned.filter(g => !g.count);
    add('库藏探索', percent(unplayed.length, owned.length), '还有新世界等着开盒', `在库的 ${owned.length} 款本体中，${unplayed.length} 款尚无游玩记录。下一次，也许可以挑一款新面孔。`);
    const categories = new Map();
    owned.forEach(g => {
      const labels = new Set(String(g.category || '').split(/[,，、]/).map(s => s.trim()).filter(Boolean));
      labels.forEach(label => categories.set(label, (categories.get(label) || 0) + 1));
    });
    for (const [category, count] of categories) {
      if (count >= 3) add('收藏口味', percent(count, owned.length), `${category}在你的库里占了一席之地`, `${owned.length} 款在库本体中，有 ${count} 款属于「${category}」。同一款游戏可属于多个类别。`);
    }
    const repeat = owned.filter(g => g.count >= 5);
    if (repeat.length) add('常驻桌面', `${repeat.length} 款`, '这些游戏已经是老朋友', `在库本体里，有 ${repeat.length} 款至少玩过 5 次。最常开的是《${[...repeat].sort((a, b) => b.count - a.count)[0].name}》。`);
  }
  const partners = new Map();
  const rivals = new Map();
  const OWNER = 'Middleman';
  for (const [name, play] of Object.entries(plays)) {
    for (const r of play.records || []) {
      const players = r.players || [];
      const me = players.find(p => p.name === OWNER);
      if (!me) continue;
      for (const partner of new Set(players.filter(p => p.name && p.name !== OWNER).map(p => p.name))) {
        if (!partners.has(partner)) partners.set(partner, { count: 0, games: new Map() });
        const stat = partners.get(partner);
        stat.count++;
        stat.games.set(name, (stat.games.get(name) || 0) + 1);
      }
      if (library[name]?.mode !== '竞争' || players.length !== 2) continue;
      const other = players.find(p => p.name !== OWNER);
      if (!other || !['胜', '负'].includes(me.result) || !['胜', '负'].includes(other.result) || me.result === other.result) continue;
      if (!rivals.has(other.name)) rivals.set(other.name, { total: 0, wins: 0, dates: new Set() });
      const stat = rivals.get(other.name);
      stat.total++;
      stat.wins += me.result === '胜' ? 1 : 0;
      stat.dates.add(r.date);
    }
  }
  for (const [name, stat] of partners) {
    if (stat.count < 10 || stat.games.size < 3) continue;
    const favorite = [...stat.games].sort((a, b) => b[1] - a[1])[0];
    add('同桌伙伴', `${stat.games.size} 款`, `你和 ${name} 的共同桌游地图`, `你们已同场玩过 ${stat.count} 局、${stat.games.size} 款游戏。开得最多的是《${favorite[0]}》，共 ${favorite[1]} 局。`);
  }
  for (const [name, stat] of rivals) {
    if (stat.total < 10 || stat.dates.size < 3) continue;
    add('双人交锋', percent(stat.wins, stat.total), `与 ${name} 交手时，你的胜率`, `跨 ${stat.dates.size} 天的 ${stat.total} 局双人竞争对局，${OWNER} 获胜 ${stat.wins} 局。仅计双方胜负明确且相反的记录。`);
  }
  const played = games.filter(g => g.count >= 5);
  if (played.length) {
    const most = [...played].sort((a, b) => b.count - a.count)[0];
    add('返场冠军', `${most.count} 局`, `《${most.name}》最常回到桌上`, '这是桌游库中累计游玩次数最多的游戏。好游戏的魅力，大概就是总想再来一局。');
  }
  return facts;
}

function setupBoardgameInsights(games, library, plays) {
  const content = document.getElementById('insight-content');
  const button = document.getElementById('insight-next');
  if (!content || !button) return;
  const facts = buildBoardgameInsights(games, library, plays);
  let remaining = [];
  let previous;
  const show = () => {
    if (!facts.length) {
      content.textContent = '再积累一些游玩记录，小发现就会出现在这里。';
      button.disabled = true;
      return;
    }
    if (!remaining.length) remaining = facts.filter(f => facts.length === 1 || f !== previous);
    const fact = remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0];
    previous = fact;
    content.replaceChildren();
    for (const [tag, className, text] of [['div', 'insight-kind', fact.kind], ['div', 'insight-value', fact.value], ['h3', 'insight-title', fact.title], ['p', 'insight-detail', fact.detail]]) {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = text;
      content.appendChild(element);
    }
    button.disabled = facts.length < 2;
  };
  button.onclick = show;
  show();
}
