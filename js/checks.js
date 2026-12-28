// ТИМЧАСОВО: видаліть разом із js/checks.js перед комітом.
import { items } from './data.js';
import { applyFilters, calculateStats, countByCategory, filterByQuery, lookupItem, matchesQuery } from './collection.js';
import { categoryLabel, levelLabel, pluralize } from './format.js';
import { delay } from './delay.js';
import { isAbortError, NotFoundError, ServiceError } from './errors.js';
import { loadDetails } from './details-loader.js';
import { createLatestRequest } from './latest-request.js';
import { createMockService, readMockOptions } from './mock-service.js';
import { isExercise, parseList } from './parse.js';
import { isCardAction } from './actions.js';
import { formDataToItem } from './form-data.js';
import { readFilterState } from './filters.js';
import { parseOptionalNumber } from './form-values.js';
import { isCategory, isCategoryFilter, isLevel, isSortKey } from './guards.js';
import { validateNotInFuture, validateTitleUnique, validateTrimmedLength } from './validators.js';
import { MUSCLE_GROUPS } from './types/exercise.js';
const make = (title, extra = {}) => ({
    id: title, title, code: 'EX-000', category: 'legs', level: 'beginner', duration: 30, reps: 1,
    addedAt: '2026-01-01', done: false, description: '', fullDescription: '', image: null, imageAlt: '',
    programLevels: [], ...extra,
});
const context = { items, currentId: null, today: '2026-12-24', now: '2026-12-24T12:00', values: {} };
const FORMS = { one: 'вправа', few: 'вправи', many: 'вправ', other: 'вправи' };
function checkSearch() {
    console.assert(matchesQuery(make('Присідання'), '  ПРИСІД '), 'регістр і пробіли');
    console.assert(matchesQuery(make('Планка'), ''), 'порожній запит');
    console.assert(filterByQuery(items, 'zzz').length === 0, 'порожній результат');
    const before = items.map((item) => item.id).join();
    applyFilters(items, { query: 'при', category: 'legs', sort: 'reps-desc' });
    console.assert(items.map((item) => item.id).join() === before, 'вихідний масив не змінено');
}
function checkStats() {
    const empty = calculateStats([]);
    console.assert(empty.average === null && empty.min === null && empty.max === null, 'статистика порожнього масиву');
    console.assert(countByCategory(items).cardio === 0, 'категорія без елементів');
    console.assert(countByCategory(items).legs > 0, 'категорія з елементами');
}
function checkLookup() {
    const found = lookupItem(items, 'ex-1');
    console.assert(found.status === 'found' && found.item.id === 'ex-1', 'наявний id');
    console.assert(lookupItem(items, 'nope').status === 'not-found', 'неіснуючий id');
    console.assert(lookupItem(items, null).status === 'not-found', 'id null');
}
function checkFormat() {
    const results = [1, 2, 5, 11, 21, 1.5].map((count) => pluralize(count, FORMS));
    console.assert(results.join() === 'вправа,вправи,вправ,вправ,вправа,вправи', `pluralize: ${results.join()}`);
    console.assert(MUSCLE_GROUPS.every((group) => categoryLabel(group) !== ''), 'підписи категорій');
    console.assert(levelLabel('high') === 'Високий', 'підпис рівня');
}
function checkValidators() {
    console.assert(validateTitleUnique('  присідання ', context) !== '', 'дублікат з іншим регістром');
    console.assert(validateTitleUnique('Присідання', { ...context, currentId: 'ex-1' }) === '', 'сама себе не дублікат');
    console.assert(validateNotInFuture('2026-12-24', context) === '', 'сьогодні');
    console.assert(validateNotInFuture('2026-12-25', context) !== '', 'завтра');
    console.assert(validateTrimmedLength(2)('   ', context) !== '', 'самі пробіли');
}
function makeFormData(entries) {
    const data = new FormData();
    for (const [name, value] of Object.entries(entries)) {
        data.set(name, value);
    }
    return data;
}
function checkGuards() {
    console.assert(isCategory('legs') && !isCategory('LEGS') && !isCategory(''), 'isCategory');
    console.assert(isLevel('high') && !isLevel('expert'), 'isLevel');
    console.assert(isCategoryFilter('all') && isCategoryFilter('core') && !isCategoryFilter('x'), 'isCategoryFilter');
    console.assert(isSortKey('reps-asc') && !isSortKey('price-asc'), 'isSortKey');
    console.assert(isCardAction('favorite') && !isCardAction(undefined) && !isCardAction('delete'), 'isCardAction');
}
function checkFormValues() {
    console.assert(parseOptionalNumber('') === null, 'порожній рядок');
    console.assert(parseOptionalNumber('   ') === null, 'рядок із пробілів');
    console.assert(parseOptionalNumber('abc') === null, 'нечисловий рядок');
    console.assert(parseOptionalNumber(' 12 ') === 12, 'число з пробілами');
    const forged = readFilterState(makeFormData({ query: 'a', category: 'hack', sort: 'DROP' }));
    console.assert(forged.category === 'all' && forged.sort === 'title-asc' && forged.query === 'a', 'підроблені значення');
    const empty = readFilterState(new FormData());
    console.assert(empty.query === '' && empty.category === 'all' && empty.sort === 'title-asc', 'порожній FormData');
}
function checkParse() {
    const valid = formDataToItem(makeFormData({
        title: '  Нова   вправа ', code: 'EX-099', category: 'core', level: 'medium',
        duration: '30', reps: '10', addedAt: '2026-12-24', description: '', image: '',
    }));
    console.assert(valid.ok && valid.item.title === 'Нова вправа', 'нормалізація пробілів');
    console.assert(valid.ok && valid.item.image === null, 'порожнє необов’язкове поле це null');
    console.assert(valid.ok && valid.item.done === false, 'невідмічений прапорець');
    const checked = formDataToItem(makeFormData({
        title: 'А', code: 'EX-001', category: 'core', level: 'medium', duration: '30', reps: '10', addedAt: '2026-12-24', done: 'true',
    }));
    console.assert(checked.ok && checked.item.done, 'відмічений прапорець');
    const bad = formDataToItem(makeFormData({ category: 'xyz', level: 'medium', duration: '30', reps: '10' }));
    console.assert(!bad.ok && bad.field === 'category', 'некоректна категорія');
    const badNumber = formDataToItem(makeFormData({ category: 'core', level: 'medium', duration: '', reps: '10' }));
    console.assert(!badNumber.ok && badNumber.field === 'duration', 'порожнє обов’язкове число');
}
async function captureError(promise) {
    try {
        await promise;
        return null;
    }
    catch (error) {
        return error;
    }
}
const fast = (extra = {}) => ({
    minDelayMs: 5, maxDelayMs: 5, failureRate: 0, random: () => 0.5, ...extra,
});
async function checkDelay() {
    const early = new AbortController();
    early.abort();
    console.assert(isAbortError(await captureError(delay(50, early.signal))), 'delay: скасовано до запуску');
    const late = new AbortController();
    setTimeout(() => late.abort(), 10);
    const lateError = await captureError(delay(500, late.signal));
    console.assert(isAbortError(lateError), 'delay: скасовано під час очікування');
    const timeoutError = await captureError(delay(500, AbortSignal.timeout(20)));
    console.assert(timeoutError instanceof DOMException && timeoutError.name === 'TimeoutError', 'delay: TimeoutError');
    const started = performance.now();
    await delay(30);
    console.assert(performance.now() - started >= 25, 'delay: чекає заданий час');
}
async function checkService() {
    const service = createMockService(fast());
    console.assert((await service.getItems()).length === items.length, 'сервіс повертає всі вправи');
    const missing = await captureError(service.getItem('x9'));
    console.assert(missing instanceof NotFoundError && missing.id === 'x9', 'NotFoundError з правильним id');
    const failing = createMockService(fast({ failureRate: 1 }));
    const failure = await captureError(failing.getItems());
    console.assert(failure instanceof ServiceError && !(failure instanceof NotFoundError), 'ServiceError при збої');
    console.assert((await service.searchItems('присід')).length >= 1, 'пошук на сервісі');
    console.assert((await service.getReviews('ex-1')).length === 3, 'відгуки про вправу');
}
function checkParseList() {
    console.assert(parseList('{"a":1}', isExercise).length === 0, 'parseList: не масив');
    const json = JSON.stringify([items[0], { id: 5 }, null]);
    console.assert(parseList(json, isExercise).length === 1, 'parseList відкидає некоректні елементи');
}
async function checkLoader() {
    const service = createMockService(fast());
    const broken = {
        ...service,
        getReviews: () => Promise.reject(new ServiceError('збій відгуків')),
    };
    const data = await loadDetails(broken, 'ex-1');
    console.assert(data.item.id === 'ex-1' && data.reviews === null, 'reviews: null, коли відгуки недоступні');
    console.assert(data.related.every((other) => other.category === data.item.category && other.level !== data.item.level), 'схожі вправи');
    const empty = await loadDetails(service, 'ex-4');
    console.assert(empty.reviews !== null && empty.reviews.length === 0, 'порожній масив відгуків');
    console.assert((await captureError(loadDetails(service, 'nope'))) instanceof NotFoundError, 'loadDetails: NotFoundError');
}
async function checkLatest() {
    const next = createLatestRequest();
    const slow = createMockService(fast({ minDelayMs: 80, maxDelayMs: 80 }));
    const first = next();
    const firstResult = captureError(slow.getItems(first));
    const second = next();
    console.assert(first.aborted && !second.aborted, 'createLatestRequest: перший скасовано');
    console.assert(isAbortError(await firstResult), 'скасований запит відхилено');
    console.assert((await slow.getItems(second)).length === items.length, 'другий запит виконується');
}
function checkOptions() {
    const valid = readMockOptions('?delay=250&failureRate=0.5');
    console.assert(valid.minDelayMs === 250 && valid.maxDelayMs === 250 && valid.failureRate === 0.5, 'readMockOptions: коректні');
    const invalid = readMockOptions('?delay=abc&failureRate=7');
    console.assert(invalid.minDelayMs === 300 && invalid.maxDelayMs === 1200 && invalid.failureRate === 0, 'readMockOptions: некоректні');
}
async function checkTiming() {
    const service = createMockService(fast({ minDelayMs: 100, maxDelayMs: 100 }));
    const sequentialStart = performance.now();
    await service.getItems();
    await service.getItems();
    await service.getItems();
    const sequential = performance.now() - sequentialStart;
    const parallelStart = performance.now();
    await Promise.all([service.getItems(), service.getItems(), service.getItems()]);
    const parallel = performance.now() - parallelStart;
    console.log(`Послідовно: ${Math.round(sequential)} мс, паралельно: ${Math.round(parallel)} мс`);
    console.assert(parallel * 2 <= sequential, 'паралельно щонайменше вдвічі швидше');
}
async function main() {
    checkSearch();
    checkStats();
    checkLookup();
    checkFormat();
    checkValidators();
    checkGuards();
    checkFormValues();
    checkParse();
    await checkDelay();
    await checkService();
    checkParseList();
    await checkLoader();
    await checkLatest();
    checkOptions();
    await checkTiming();
    console.log('Перевірки завершено');
}
await main();
//# sourceMappingURL=checks.js.map