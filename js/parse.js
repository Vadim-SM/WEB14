import { isCategory, isLevel } from './guards.js';
export function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isProgramLevel(value) {
    return isRecord(value)
        && typeof value['level'] === 'string'
        && typeof value['sets'] === 'number'
        && typeof value['reps'] === 'number';
}
export function isExercise(value) {
    if (!isRecord(value)) {
        return false;
    }
    const { id, title, code, category, level, duration, reps, addedAt, done, description, fullDescription, image, imageAlt, programLevels } = value;
    if (!Array.isArray(programLevels)) {
        return false;
    }
    const levels = programLevels;
    return typeof id === 'string' && typeof title === 'string' && typeof code === 'string'
        && typeof category === 'string' && isCategory(category)
        && typeof level === 'string' && isLevel(level)
        && typeof duration === 'number' && typeof reps === 'number'
        && typeof addedAt === 'string' && typeof done === 'boolean'
        && typeof description === 'string' && typeof fullDescription === 'string'
        && (image === null || typeof image === 'string') && typeof imageAlt === 'string'
        && levels.every(isProgramLevel);
}
export function isReview(value) {
    return isRecord(value)
        && typeof value['id'] === 'string'
        && typeof value['itemId'] === 'string'
        && typeof value['author'] === 'string'
        && typeof value['rating'] === 'number'
        && typeof value['text'] === 'string'
        && typeof value['createdAt'] === 'string';
}
export function parseList(json, isItem) {
    const data = JSON.parse(json);
    if (!Array.isArray(data)) {
        return [];
    }
    const values = data;
    return values.filter(isItem);
}
export function parseOne(json, isItem) {
    const data = JSON.parse(json);
    return isItem(data) ? data : null;
}
//# sourceMappingURL=parse.js.map