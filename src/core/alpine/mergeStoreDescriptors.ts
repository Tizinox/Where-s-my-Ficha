/**
 * @file src/core/alpine/mergeStoreDescriptors.ts
 * Utilidades tipadas para componer módulos/mixins de Alpine Store preservando
 * TODOS los getters, setters y firmas exactas de métodos en TypeScript.
 */

export function defineStoreMixin<Ctx = Record<string, any>>() {
  return <M extends Record<string, any>>(mixin: M & ThisType<Ctx>): M => mixin;
}

export function mergeStoreDescriptors<T extends object>(base: T): T;
export function mergeStoreDescriptors<T extends object, A extends object>(base: T, a: A): T & A;
export function mergeStoreDescriptors<T extends object, A extends object, B extends object>(base: T, a: A, b: B): T & A & B;
export function mergeStoreDescriptors<T extends object, A extends object, B extends object, C extends object>(
  base: T,
  a: A,
  b: B,
  c: C
): T & A & B & C;
export function mergeStoreDescriptors<T extends object, A extends object, B extends object, C extends object, D extends object>(
  base: T,
  a: A,
  b: B,
  c: C,
  d: D
): T & A & B & C & D;
export function mergeStoreDescriptors<
  T extends object,
  A extends object,
  B extends object,
  C extends object,
  D extends object,
  E extends object,
>(base: T, a: A, b: B, c: C, d: D, e: E): T & A & B & C & D & E;
export function mergeStoreDescriptors<T extends Record<string, any>>(
  base: T,
  ...mixins: Array<Record<string, any> | null | undefined>
): T & Record<string, any>;
export function mergeStoreDescriptors<T extends Record<string, any>>(
  base: T,
  ...mixins: Array<Record<string, any> | null | undefined>
): any {
  for (const mixin of mixins) {
    if (!mixin || typeof mixin !== 'object') continue;
    const descriptors = Object.getOwnPropertyDescriptors(mixin);
    Object.defineProperties(base, descriptors);
  }
  return base;
}
