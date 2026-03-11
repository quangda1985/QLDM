import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

/**
 * GET /api/ranking/config?year=2026&configId=xxx
 * Get ranking configs filtered by year, or a specific config
 */
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const configId = searchParams.get('configId');
    const year = searchParams.get('year');

    if (configId) {
        const { data: config } = await supabase
            .from('ranking_configs')
            .select('*')
            .eq('id', configId)
            .single();

        const { data: criteria } = await supabase
            .from('ranking_criteria')
            .select('*')
            .eq('config_id', configId)
            .order('id');

        return NextResponse.json({ config, criteria: criteria || [] });
    }

    // List all configs, optionally filtered by year
    let query = supabase
        .from('ranking_configs')
        .select('*')
        .order('year', { ascending: false });

    if (year) {
        query = query.eq('year', parseInt(year));
    }

    const { data: configs } = await query;

    return NextResponse.json({ configs: configs || [] });
}

/**
 * POST /api/ranking/config
 * Create or update a ranking config
 * Body: { name, year, criteria: [{nvlCode, nvlName, weight, minValue, maxValue}], configId? }
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { name, year, criteria, configId } = body;

        if (!name || !year || !criteria || criteria.length === 0) {
            return NextResponse.json({ error: 'name, year, and criteria are required' }, { status: 400 });
        }

        // Validate total weight ≈ 1.0
        const totalWeight = criteria.reduce((sum: number, c: { weight: number }) => sum + c.weight, 0);
        if (Math.abs(totalWeight - 1.0) > 0.01) {
            return NextResponse.json({
                error: `Tổng hệ số phải = 1.0 (hiện tại: ${totalWeight.toFixed(3)})`
            }, { status: 400 });
        }

        let targetConfigId = configId;

        if (configId) {
            // Update existing config
            await supabase
                .from('ranking_configs')
                .update({ name, year })
                .eq('id', configId);

            // Delete old criteria
            await supabase
                .from('ranking_criteria')
                .delete()
                .eq('config_id', configId);
        } else {
            // Create new config
            const { data: newConfig, error } = await supabase
                .from('ranking_configs')
                .insert({ name, year, is_default: false })
                .select()
                .single();

            if (error || !newConfig) {
                return NextResponse.json({ error: `DB error: ${error?.message}` }, { status: 500 });
            }
            targetConfigId = newConfig.id;
        }

        // Insert criteria
        const criteriaRows = criteria.map((c: {
            nvlCode: string; nvlName: string; weight: number; minValue: number; maxValue: number;
        }) => ({
            config_id: targetConfigId,
            nvl_code: c.nvlCode,
            nvl_name: c.nvlName,
            weight: c.weight,
            min_value: c.minValue,
            max_value: c.maxValue,
        }));

        const { error: insertError } = await supabase
            .from('ranking_criteria')
            .insert(criteriaRows);

        if (insertError) {
            return NextResponse.json({ error: `Insert criteria error: ${insertError.message}` }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            configId: targetConfigId,
            year,
            criteriaCount: criteria.length,
        });
    } catch (error) {
        return NextResponse.json({
            error: `Server error: ${error instanceof Error ? error.message : 'Unknown'}`
        }, { status: 500 });
    }
}
