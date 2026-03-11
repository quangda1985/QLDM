import { supabase } from './supabase';

// ============ Types ============

export interface UsageResult {
    breweryId: string;
    nvlCode: string;
    nvlName: string;
    source: 'nvl' | 'energy';
    usagePer1000L: number;
    totalMass: number;
    totalVolume: number;
    costPer1000L: number;
    avgPrice: number;
}

export interface RankingCriteria {
    nvlCode: string;
    nvlName: string;
    weight: number;
    minValue: number;
    maxValue: number;
}

export interface KPIScore {
    breweryId: string;
    nvlCode: string;
    actualValue: number;
    score: number;
    weightedScore: number;
}

export interface BrewerySummary {
    breweryId: string;
    totalScore: number;
    rank: number;
    scores: KPIScore[];
}

// ============ Scoring Functions ============

/**
 * Calculate score for a single value against min/max benchmarks
 * Lower actual = better (score closer to 100)
 */
export function calculateScore(actual: number, min: number, max: number): number {
    if (min === max) return actual <= min ? 100 : 0;
    if (actual <= min) return 100;
    if (actual >= max) return 0;
    return ((max - actual) / (max - min)) * 100;
}

/**
 * Calculate weighted score
 */
export function calculateWeightedScore(score: number, weight: number): number {
    return score * weight;
}

// ============ Constants ============

const DEFAULT_LAGER_PLATO = 10.3; // Fallback if not configured

// ============ Tầng 1: Usage Calculation ============

/**
 * Get configurable Lager Plato from app_settings
 */
async function getLagerPlato(): Promise<number> {
    const { data } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'lager_plato')
        .single();

    return data ? parseFloat(data.value) : DEFAULT_LAGER_PLATO;
}

/**
 * Get Plato conversion map from beer_types table
 */
async function getBeerPlatoMap(): Promise<Map<string, number>> {
    const { data } = await supabase
        .from('beer_types')
        .select('beer_code, plato');

    const map = new Map<string, number>();
    if (data) {
        for (const row of data) {
            map.set(row.beer_code, row.plato);
        }
    }
    return map;
}

/**
 * Convert production volume to lager equivalent
 * V_lager = V × (Plato_beer / Plato_lager)
 */
function toLagerVolume(volume: number, beerPlato: number, lagerPlato: number): number {
    return volume * (beerPlato / lagerPlato);
}

/**
 * Calculate usage for ALL NVL from dm_data (aggregated by brewery + NVL code)
 * Formula: Usage = Σ(Định mức × SL_lager) / Σ(SL_lager)
 * Where SL_lager = Sản lượng × (Plato_bia / Plato_lager)
 */
export async function calculateNVLUsage(uploadId: string): Promise<UsageResult[]> {
    // Get Plato configs
    const lagerPlato = await getLagerPlato();
    const platoMap = await getBeerPlatoMap();

    // Get all dm_data for this upload (including beer_code for conversion)
    const { data: rawData, error } = await supabase
        .from('dm_data')
        .select('brewery_id, beer_code, nvl_group_code, nvl_group_name, dinh_muc, san_luong, gia_thanh, don_gia_tb')
        .eq('upload_id', uploadId);

    if (error || !rawData) {
        console.error('Error fetching dm_data:', error);
        return [];
    }

    // Aggregate by brewery + NVL code (with lager-converted volumes)
    const aggregated = new Map<string, {
        breweryId: string;
        nvlCode: string;
        nvlName: string;
        totalDMxSL: number;  // Σ(Định mức × SL_lager)
        totalSL: number;     // Σ(SL_lager)
        totalGT: number;     // Σ(Giá thành)
        totalDG: number;
        count: number;
    }>();

    for (const row of rawData) {
        const key = `${row.brewery_id}|${row.nvl_group_code}`;
        const beerPlato = platoMap.get(row.beer_code) || lagerPlato;
        const slLager = toLagerVolume(row.san_luong || 0, beerPlato, lagerPlato);

        const existing = aggregated.get(key);
        if (existing) {
            existing.totalDMxSL += (row.dinh_muc || 0) * slLager;
            existing.totalSL += slLager;
            existing.totalGT += row.gia_thanh || 0;
            existing.totalDG += row.don_gia_tb || 0;
            existing.count += 1;
        } else {
            aggregated.set(key, {
                breweryId: row.brewery_id,
                nvlCode: row.nvl_group_code,
                nvlName: row.nvl_group_name,
                totalDMxSL: (row.dinh_muc || 0) * slLager,
                totalSL: slLager,
                totalGT: row.gia_thanh || 0,
                totalDG: row.don_gia_tb || 0,
                count: 1,
            });
        }
    }

    // Convert to UsageResult
    const results: UsageResult[] = [];
    for (const agg of aggregated.values()) {
        const usagePer1000L = agg.totalSL > 0 ? agg.totalDMxSL / agg.totalSL : 0;
        results.push({
            breweryId: agg.breweryId,
            nvlCode: agg.nvlCode,
            nvlName: agg.nvlName,
            source: 'nvl',
            usagePer1000L,
            totalMass: agg.totalDMxSL,
            totalVolume: agg.totalSL,
            costPer1000L: agg.totalSL > 0 ? agg.totalGT / agg.totalSL : 0,
            avgPrice: agg.count > 0 ? agg.totalDG / agg.count : 0,
        });
    }

    return results;
}

/**
 * Get energy usage directly from energy_data (already in usage/1000L lager)
 */
export async function getEnergyUsage(uploadId: string): Promise<UsageResult[]> {
    const { data, error } = await supabase
        .from('energy_data')
        .select('brewery_id, energy_code, energy_name, dinh_muc')
        .eq('upload_id', uploadId);

    if (error || !data) {
        console.error('Error fetching energy_data:', error);
        return [];
    }

    return data.map((row) => ({
        breweryId: row.brewery_id,
        nvlCode: row.energy_code,
        nvlName: row.energy_name,
        source: 'energy' as const,
        usagePer1000L: row.dinh_muc,
        totalMass: 0,
        totalVolume: 0,
        costPer1000L: 0,
        avgPrice: 0,
    }));
}

/**
 * Store usage results into nvl_usage table
 */
export async function storeUsageResults(
    uploadId: string,
    month: number,
    year: number,
    results: UsageResult[]
): Promise<void> {
    // Delete old results for this upload
    await supabase.from('nvl_usage').delete().eq('upload_id', uploadId);

    // Insert new results in batches
    const BATCH_SIZE = 500;
    for (let i = 0; i < results.length; i += BATCH_SIZE) {
        const batch = results.slice(i, i + BATCH_SIZE).map((r) => ({
            upload_id: uploadId,
            brewery_id: r.breweryId,
            month,
            year,
            nvl_code: r.nvlCode,
            nvl_name: r.nvlName,
            source: r.source,
            usage_per_1000l: r.usagePer1000L,
            total_mass: r.totalMass,
            total_volume: r.totalVolume,
            cost_per_1000l: r.costPer1000L,
            avg_price: r.avgPrice,
        }));

        const { error } = await supabase.from('nvl_usage').insert(batch);
        if (error) console.error('Insert nvl_usage error:', error);
    }
}

// ============ Tầng 2: Ranking Calculation ============

/**
 * Calculate KPI scores for all breweries using a ranking config
 */
export async function calculateRanking(
    uploadId: string,
    configId: string,
    month: number,
    year: number
): Promise<BrewerySummary[]> {
    // 1. Get ranking criteria
    const { data: criteria } = await supabase
        .from('ranking_criteria')
        .select('*')
        .eq('config_id', configId);

    if (!criteria || criteria.length === 0) {
        console.error('No criteria found for config:', configId);
        return [];
    }

    // 2. Get usage data for this upload
    const { data: usageData } = await supabase
        .from('nvl_usage')
        .select('*')
        .eq('upload_id', uploadId);

    if (!usageData || usageData.length === 0) {
        console.error('No usage data found for upload:', uploadId);
        return [];
    }

    // 3. Group usage by brewery
    const breweryUsage = new Map<string, Map<string, number>>();
    for (const u of usageData) {
        if (!breweryUsage.has(u.brewery_id)) {
            breweryUsage.set(u.brewery_id, new Map());
        }
        breweryUsage.get(u.brewery_id)!.set(u.nvl_code, u.usage_per_1000l);
    }

    // 4. Calculate scores for each brewery
    const summaries: BrewerySummary[] = [];
    const allScores: KPIScore[] = [];

    for (const [breweryId, usageMap] of breweryUsage.entries()) {
        const scores: KPIScore[] = [];
        let totalScore = 0;

        for (const crit of criteria) {
            const actualValue = usageMap.get(crit.nvl_code) ?? 0;
            const score = calculateScore(actualValue, crit.min_value, crit.max_value);
            const weightedScore = calculateWeightedScore(score, crit.weight);

            scores.push({
                breweryId,
                nvlCode: crit.nvl_code,
                actualValue,
                score,
                weightedScore,
            });

            totalScore += weightedScore;
        }

        allScores.push(...scores);
        summaries.push({ breweryId, totalScore, rank: 0, scores });
    }

    // 5. Sort and assign ranks
    summaries.sort((a, b) => b.totalScore - a.totalScore);
    summaries.forEach((s, i) => { s.rank = i + 1; });

    // 6. Save to DB
    // Delete old scores
    await supabase.from('kpi_scores').delete().match({ upload_id: uploadId, config_id: configId });
    await supabase.from('brewery_kpi_summary').delete().match({ upload_id: uploadId, config_id: configId });

    // Insert kpi_scores in batches
    const BATCH_SIZE = 500;
    for (let i = 0; i < allScores.length; i += BATCH_SIZE) {
        const batch = allScores.slice(i, i + BATCH_SIZE).map((s) => ({
            upload_id: uploadId,
            config_id: configId,
            brewery_id: s.breweryId,
            month,
            year,
            nvl_code: s.nvlCode,
            actual_value: s.actualValue,
            score: s.score,
            weighted_score: s.weightedScore,
        }));
        await supabase.from('kpi_scores').insert(batch);
    }

    // Insert summaries
    const summaryRows = summaries.map((s) => ({
        upload_id: uploadId,
        config_id: configId,
        brewery_id: s.breweryId,
        month,
        year,
        total_score: s.totalScore,
        rank: s.rank,
    }));
    await supabase.from('brewery_kpi_summary').insert(summaryRows);

    return summaries;
}
