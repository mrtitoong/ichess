// PROTOTYPE - NOT FOR PRODUCTION. ADR-0008 Key Interfaces shape (two sections are enough to test arrays and readonly).
export interface EngineLevel { readonly name: string; readonly N: number; readonly maxLossCp: number; readonly blunderChance: number; readonly depth: number; }
export interface EngineTuning { readonly analysis_depth: number; readonly levels: readonly EngineLevel[]; }
export interface StorageTuning { readonly open_timeout_ms: number; readonly lock_wait_ms: number; }
export interface TuningConfig { readonly engine: EngineTuning; readonly storage: StorageTuning; }
