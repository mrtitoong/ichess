// PROTOTYPE - NOT FOR PRODUCTION. Static JSON import (ADR-0006 Verification 1).
import lesson from '../data/lesson.json';
const v: number = lesson.version;          // typed from the JSON: must be number
const id: string = lesson.id;
document.body.textContent = `${id} v${v} ${lesson.title}`;
