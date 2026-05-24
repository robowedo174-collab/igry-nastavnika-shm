import React, { useMemo, useRef, useState } from 'react';
import { games, situations } from './data/games.js';
import { Search, Star, ShieldAlert, Users, Clock, MapPin, SlidersHorizontal } from 'lucide-react';

const situationEntries = Object.entries(situations);

function getSavedFavorites() {
  try { return JSON.parse(localStorage.getItem('shm_favorites') || '[]'); }
  catch { return []; }
}

function App() {
  const [selectedSituation, setSelectedSituation] = useState('all');
  const [query, setQuery] = useState('');
  const [onlyIndoor, setOnlyIndoor] = useState(false);
  const [lowRisk, setLowRisk] = useState(false);
  const [selectedGame, setSelectedGame] = useState(null);
  const [favorites, setFavorites] = useState(getSavedFavorites);
  const gamesListRef = useRef(null);

  const recommendedIds = selectedSituation !== 'all' ? situations[selectedSituation]?.ids || [] : [];

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = [...games];

    if (selectedSituation !== 'all') {
      list = list.filter((game) => game.situations.includes(selectedSituation));
      list.sort((a, b) => recommendedIds.indexOf(a.id) - recommendedIds.indexOf(b.id));
    }

    if (q) {
      list = list.filter((game) => [
        game.title,
        game.id,
        game.when,
        game.essence,
        game.explainToKids,
        game.props?.join(' '),
        game.develops?.join(' ')
      ]
        .join(' ')
        .toLowerCase()
        .includes(q));
    }

    if (onlyIndoor) list = list.filter((game) => game.indoors);
    if (lowRisk) list = list.filter((game) => game.riskLevel === 'низкий');

    return list;
  }, [query, selectedSituation, onlyIndoor, lowRisk, recommendedIds]);

  function toggleFavorite(id) {
    const next = favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id];
    setFavorites(next);
    localStorage.setItem('shm_favorites', JSON.stringify(next));
  }

  function selectSituation(key) {
    setSelectedSituation(key);
    window.requestAnimationFrame(() => {
      gamesListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const currentSituation = selectedSituation !== 'all' ? situations[selectedSituation] : null;

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Школа Мужества · MVP</p>
          <h1>Игры наставника</h1>
          <p className="hero-text">Выбери состояние отряда — получи 2–5 проверенных игр за минуту.</p>
        </div>
        <div className="hero-badge">36 игр</div>
      </header>

      <section className="panel">
        <h2>Что сейчас нужно отряду?</h2>
        <div className="situation-grid">
          <button
            className={`situation-card ${selectedSituation === 'all' ? 'active' : ''}`}
            onClick={() => selectSituation('all')}
          >
            <strong>Все игры</strong>
            <span>Показать всю короткую подборку</span>
          </button>
          {situationEntries.map(([key, item]) => (
            <button
              key={key}
              className={`situation-card ${selectedSituation === key ? 'active' : ''}`}
              onClick={() => selectSituation(key)}
            >
              <strong>{item.label}</strong>
              <span>{item.goal}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="toolbar">
        <label className="search-box">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск: внимание, дождь, мяч..." />
        </label>
        <button className={`filter-pill ${onlyIndoor ? 'active' : ''}`} onClick={() => setOnlyIndoor(!onlyIndoor)}>
          <SlidersHorizontal size={16} /> В помещении
        </button>
        <button className={`filter-pill ${lowRisk ? 'active' : ''}`} onClick={() => setLowRisk(!lowRisk)}>
          <ShieldAlert size={16} /> Низкий риск
        </button>
      </section>

      {currentSituation && (
        <div className="recommendation-note">
          <strong>Цель:</strong> {currentSituation.goal}. Показываю игры, заранее отобранные под эту ситуацию.
        </div>
      )}

      <main className="games-list" ref={gamesListRef}>
        {filteredGames.map((game) => (
          <article className="game-card" key={game.id}>
            <div className="game-card-header">
              <div>
                <div className="game-id">{game.id}</div>
                <h3>{game.title}</h3>
              </div>
              <button className="favorite-button" onClick={() => toggleFavorite(game.id)} aria-label="Добавить в избранное">
                <Star size={20} fill={favorites.includes(game.id) ? 'currentColor' : 'none'} />
              </button>
            </div>
            <p className="mechanic">{game.essence}</p>
            <div className="meta-row">
              <span><Clock size={15} /> {game.duration || 'время не указано'}</span>
              <span><Users size={15} /> {game.participants || 'участники не указаны'}</span>
              <span><MapPin size={15} /> {game.place || 'место не указано'}</span>
              <span><ShieldAlert size={15} /> риск: {game.riskLevel}</span>
            </div>
            <div className="tags">
              {game.situations.slice(0, 3).map((key) => <span key={key}>{situations[key]?.label || key}</span>)}
            </div>
            <button className="primary-button" onClick={() => setSelectedGame(game)}>Открыть карточку</button>
          </article>
        ))}
      </main>

      {filteredGames.length === 0 && (
        <div className="empty-state">Ничего не найдено. Убери часть фильтров или измени запрос.</div>
      )}

      {selectedGame && (
        <GameModal
          game={selectedGame}
          onClose={() => setSelectedGame(null)}
          isFavorite={favorites.includes(selectedGame.id)}
          toggleFavorite={() => toggleFavorite(selectedGame.id)}
        />
      )}
    </div>
  );
}

function GameModal({ game, onClose, isFavorite, toggleFavorite }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="close-button" onClick={onClose}>×</button>
        <div className="game-id">{game.id}</div>
        <h2>{game.title}</h2>
        <button className="favorite-inline" onClick={toggleFavorite}>
          <Star size={18} fill={isFavorite ? 'currentColor' : 'none'} /> {isFavorite ? 'В избранном' : 'В избранное'}
        </button>

        <div className="quick-facts" aria-label="Быстрая информация">
          <span><strong>Возраст</strong>{game.age || 'TODO: уточнить'}</span>
          <span><strong>Время</strong>{game.duration || 'TODO: уточнить'}</span>
          <span><strong>Место</strong>{game.place || 'TODO: уточнить'}</span>
          <span><strong>Участники</strong>{game.participants || 'TODO: уточнить'}</span>
        </div>

        <InfoBlock title="Реквизит" items={game.props} variant="props" />
        <InfoBlock title="Чем заменить реквизит" text={game.propsSubstitution} />
        <InfoBlock title="Суть игры" text={game.essence} />
        <InfoBlock title="Как объяснить детям" text={game.explainToKids} />
        <InfoBlock title="Как провести" items={game.howToRun} ordered />
        <InfoBlock title="Как определяется победитель" text={game.winCondition} />
        <InfoBlock title="Безопасность" items={game.safety} variant="safety" />
        <InfoBlock title="Что развивает" items={game.develops} />
        <InfoBlock title="Роли для детей" items={game.childRoles} />
        <InfoBlock title="Вопрос после игры" text={game.reflectionQuestion} />
        <InfoBlock title="Что важно не исказить" text={game.doNotDistort} />
        <InfoBlock title="Комментарий по адаптации" text={game.adaptationComment} />
      </section>
    </div>
  );
}

function InfoBlock({ title, text, items, ordered = false, variant = '' }) {
  const cleanItems = Array.isArray(items) ? items.filter(Boolean) : [];
  if (!text && cleanItems.length === 0) return null;
  const ListTag = ordered ? 'ol' : 'ul';

  return (
    <div className={`info-block ${variant ? `info-block-${variant}` : ''}`}>
      <h4>{title}</h4>
      {text && <p>{text}</p>}
      {cleanItems.length > 0 && (
        <ListTag>
          {cleanItems.map((item) => <li key={item}>{item}</li>)}
        </ListTag>
      )}
    </div>
  );
}

export default App;
