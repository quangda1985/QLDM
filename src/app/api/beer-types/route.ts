import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

/**
 * GET /api/beer-types
 * Get all beer types with Plato values + lager Plato setting
 */
export async function GET() {
    const { data, error } = await supabase
        .from('beer_types')
        .select('*')
        .order('beer_code');

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get lager Plato from app_settings
    const { data: setting } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'lager_plato')
        .single();

    return NextResponse.json({
        beerTypes: data || [],
        lagerPlato: setting ? parseFloat(setting.value) : 10.3,
    });
}

/**
 * POST /api/beer-types
 * Update Plato values for beer types + lager Plato
 * Body: { beerTypes: [{beerCode, beerName, plato}], lagerPlato?: number }
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { beerTypes, lagerPlato } = body;

        if (!beerTypes || beerTypes.length === 0) {
            return NextResponse.json({ error: 'beerTypes array required' }, { status: 400 });
        }

        // Save lager Plato if provided
        if (lagerPlato != null) {
            await supabase
                .from('app_settings')
                .upsert({ key: 'lager_plato', value: String(lagerPlato) }, { onConflict: 'key' });
        }

        const rows = beerTypes.map((bt: { beerCode: string; beerName: string; plato: number }) => ({
            beer_code: bt.beerCode,
            beer_name: bt.beerName,
            plato: bt.plato,
        }));

        const { error } = await supabase
            .from('beer_types')
            .upsert(rows, { onConflict: 'beer_code' });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true, count: rows.length, lagerPlato });
    } catch (error) {
        return NextResponse.json({
            error: `Server error: ${error instanceof Error ? error.message : 'Unknown'}`
        }, { status: 500 });
    }
}

/**
 * PUT /api/beer-types
 * Auto-populate beer types from uploaded dm_data
 */
export async function PUT() {
    try {
        // Get unique beer codes from dm_data
        const { data: rawData } = await supabase
            .from('dm_data')
            .select('beer_code, beer_name');

        if (!rawData || rawData.length === 0) {
            return NextResponse.json({ error: 'No data uploaded yet' }, { status: 400 });
        }

        // Get unique beer codes
        const beerMap = new Map<string, string>();
        for (const row of rawData) {
            if (row.beer_code && !beerMap.has(row.beer_code)) {
                beerMap.set(row.beer_code, row.beer_name);
            }
        }

        // Upsert into beer_types with default Plato = 10.3 (lager)
        const rows = [...beerMap.entries()].map(([code, name]) => ({
            beer_code: code,
            beer_name: name,
            plato: 10.3, // Default to lager, user will update
        }));

        const { error } = await supabase
            .from('beer_types')
            .upsert(rows, { onConflict: 'beer_code', ignoreDuplicates: true });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            populated: rows.length,
            beerTypes: rows.map(r => ({ beerCode: r.beer_code, beerName: r.beer_name, plato: r.plato })),
        });
    } catch (error) {
        return NextResponse.json({
            error: `Server error: ${error instanceof Error ? error.message : 'Unknown'}`
        }, { status: 500 });
    }
}
