// ═══════════════════════════════════════════════════════
// НАСТРОЙКИ БЛОГА — правь значения здесь, сайт обновится сам
// ═══════════════════════════════════════════════════════

export const SITE = {
  title: 'Денис · 1С × ИИ × Bitrix24',
  tagline: 'Кейсы, код, обмен данными',
  motto: 'Только на опыте — только хардкор',
  description:
    'Практический блог программиста 1С: обмен и интеграция 1С с Битрикс24, автоматизация процессов в 1С, искусственный интеллект в конфигурациях, собственные решения и разборы.',
  author: 'Денис',
  locale: 'ru-RU',
  url: 'https://iron1c.ru',
};

export const CONTACTS = {
  telegram: 'https://t.me/agent_v_terminale',
  email: '', // TODO: добавь почту для заявок, когда решишь
};

/** Рубрики сайта. Цвет плашки используется в карточках и на страницах статей. */
export const RUBRICS = [
  { slug: 'ai',        name: 'ИИ в 1С',            color: '#3E7BFA' },
  { slug: 'exchange',  name: 'Обмен 1С ↔ Битрикс24', color: '#22C55E' },
  { slug: 'solutions', name: 'Решения автора',      color: '#F59E0B' },
  { slug: 'news',      name: 'Новости и разборы',   color: '#A855F7' },
  { slug: 'tips',      name: 'Советы и практика',   color: '#EF4444' },
  { slug: 'instructions', name: 'Инструкции',       color: '#14B8A6' },
  { slug: 'pain',      name: 'Боль-посты',          color: '#EF4444' },
];

export function rubricBySlug(slug) {
  return RUBRICS.find((r) => r.slug === slug);
}
