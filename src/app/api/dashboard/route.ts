import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

/**
 * GET /api/dashboard
 * Get dashboard data: usage + metrics for charts
 * Query params: year, month, brewery, material, uploadId
 */
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get('year') || '2026';
    const month = searchParams.get('month');
    const brewery = searchParams.get('brewery');
    const material = searchParams.get('material');

    // Get latest upload(s) for the period
    let uploadsQuery = supabase
        .from('dm_uploads')
        .select('*')
        .eq('year', parseInt(year))
        .order('uploaded_at', { ascending: false });

    if (month && month !== 'all') {
        uploadsQuery = uploadsQuery.eq('month', parseInt(month));
    }

    const { data: uploads } = await uploadsQuery;

    if (!uploads || uploads.length === 0) {
        return NextResponse.json({
            hasData: false,
            uploads: [],
            usage: [],
            metrics: null,
            breweries: [],
            materials: [],
        });
    }

    // Get NVL usage data
    const uploadIds = uploads.map(u => u.id);
    let usageQuery = supabase
        .from('nvl_usage')
        .select('*')
        .in('upload_id', uploadIds);

    if (brewery && brewery !== 'all') {
        usageQuery = usageQuery.eq('brewery_id', brewery);
    }
    if (material && material !== 'all') {
        usageQuery = usageQuery.eq('nvl_code', material);
    }

    const { data: usage } = await usageQuery;

    // Get unique breweries and materials from usage
    const brewerySet = new Set((usage || []).map(u => u.brewery_id));
    const materialSet = new Set((usage || []).map(u => u.nvl_code));

    // Calculate summary metrics
    const allUsage = usage || [];
    let totalUsage = 0;
    let totalCost = 0;
    let count = 0;

    for (const u of allUsage) {
        totalUsage += u.usage_per_1000l || 0;
        totalCost += u.cost_per_1000l || 0;
        count++;
    }

    const avgUsage = count > 0 ? totalUsage / count : 0;
    const avgCost = count > 0 ? totalCost / count : 0;

    // Get ranking summary if exists
    const { data: ranking } = await supabase
        .from('brewery_kpi_summary')
        .select('*')
        .in('upload_id', uploadIds)
        .order('rank');

    return NextResponse.json({
        hasData: true,
        uploads,
        usage: allUsage,
        metrics: {
            avgUsagePer1000L: Math.round(avgUsage * 100) / 100,
            avgCostPer1000L: Math.round(avgCost),
            breweryCount: brewerySet.size,
            materialCount: materialSet.size,
        },
        ranking: ranking || [],
        breweries: [...brewerySet].sort(),
        materials: [...materialSet].sort(),
    });
}
