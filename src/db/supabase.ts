import dotenv from 'dotenv';
dotenv.config();

export interface SupabaseCitizenRecord {
  citizen_id: string;
  nickname: string;
  score: number;
  updated_at?: string;
}

export interface SupabaseRoundRecord {
  round_id: number;
  winner: 'A' | 'B';
  votes_a: number;
  votes_b: number;
  prosperity: number;
  tx_hash: string | null;
  created_at?: string;
}

export interface SupabaseBuildingNFTRecord {
  token_id: number;
  owner_nickname: string;
  building_type: string;
  tx_hash: string | null;
  created_at?: string;
}

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || '';

/**
 * Service to sync game state with Supabase Realtime Database.
 */
export class SupabaseService {
  private isConfigured: boolean;

  constructor() {
    this.isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY && !SUPABASE_URL.includes('your_supabase'));
    if (this.isConfigured) {
      console.log('[Supabase] Configured and active:', SUPABASE_URL);
    } else {
      console.log('[Supabase] Keys unconfigured — running in local memory mode.');
    }
  }

  public async upsertCitizen(citizenId: string, nickname: string, score: number): Promise<void> {
    if (!this.isConfigured) return;
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/citizens`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          citizen_id: citizenId,
          nickname,
          score,
          updated_at: new Date().toISOString()
        })
      });
    } catch (err) {
      console.warn('[Supabase] upsertCitizen warning:', (err as Error).message);
    }
  }

  public async saveRoundResult(record: SupabaseRoundRecord): Promise<void> {
    if (!this.isConfigured) return;
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/round_results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        },
        body: JSON.stringify(record)
      });
    } catch (err) {
      console.warn('[Supabase] saveRoundResult warning:', (err as Error).message);
    }
  }

  public async saveBuildingNFT(record: SupabaseBuildingNFTRecord): Promise<void> {
    if (!this.isConfigured) return;
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/building_nfts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        },
        body: JSON.stringify(record)
      });
    } catch (err) {
      console.warn('[Supabase] saveBuildingNFT warning:', (err as Error).message);
    }
  }
}

export const supabaseService = new SupabaseService();
