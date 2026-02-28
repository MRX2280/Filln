cd ~/Filln

cat > index.js << 'EOF'
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const KP_KEY = 'cf646cab-40db-4a75-8476-a5c3296ba899';
const CACHE = new Map();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 часа

const SAMPLE_VIDEOS = [
  "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
  "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
  "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4"
];

async function getCached(path) {
  const now = Date.now();
  if (CACHE.has(path) && now - CACHE.get(path).time < CACHE_TTL) {
    console.log(`✅ Кэш hit: ${path}`);
    return CACHE.get(path).data;
  }
  console.log(`🔄 Запрос к Kinopoisk: ${path}`);
  try {
    const response = await fetch(`https://kinopoiskapiunofficial.tech${path}`, {
      headers: { 
        'X-API-KEY': KP_KEY, 
        'Content-Type': 'application/json' 
      }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    CACHE.set(path, { data, time: now });
    console.log(`✅ Успешно получено ${data.films?.length || 0} фильмов`);
    return data;
  } catch (err) {
    console.error(`❌ Ошибка Kinopoisk:`, err.message);
    throw err;
  }
}

app.get('/films', async (req, res) => {
  try {
    const data = await getCached('/api/v2.2/films/top?type=TOP_100_POPULAR_FILMS');
    const films = data.films.slice(0, 30).map((film, index) => ({
      id: film.filmId,
      title: film.nameRu || film.nameOriginal,
      genre: film.genres && film.genres.length ? film.genres[0].genre : 'Фильм',
      posterUrl: film.posterUrlPreview || film.posterUrl,
      videoUrl: SAMPLE_VIDEOS[index % SAMPLE_VIDEOS.length]
    }));
    res.json(films);
  } catch (err) {
    console.error('❌ Ошибка в /films:', err.message);
    res.status(500).json({ error: 'Сервер не смог получить данные от Кинопоиска' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Epizodka backend успешно запущен на порту ${PORT}`);
  console.log(`📡 Тестируй: curl http://localhost:3000/films`);
});
EOF

echo "✅ index.js исправлен с правильным типом TOP_100_POPULAR_FILMS!"
