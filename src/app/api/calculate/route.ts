import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import {
    calculateNVLUsage,
    getEnergyUsage,
    storeUsageResults,
    calculateRanking,
} from '@/lib/kpi-calculator';

/**
 * POST /api/calculate
 * Trigger usage calculation + ranking for an upload
 * Body: { uploadId: string, configId?: string }
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { uploadId, configId } = body;

        if (!uploadId) {
            return NextResponse.json({ error: 'uploadId is required' }, { status: 400 });
        }

        // Get upload info
        const { data: upload } = await supabase
            .from('dm_uploads')
            .select('*')
            .eq('id', uploadId)
            .single();

        if (!upload) {
            return NextResponse.json({ error: 'Upload not found' }, { status: 404 });
        }

        // ============ Tầng 1: Calculate Usage ============
        let usageResults: Awaited<ReturnType<typeof calculateNVLUsage>> = [];

        if (upload.file_type === 'nvl') {
            // Calculate NVL usage from raw data
            usageResults = await calculateNVLUsage(uploadId);
        } else if (upload.file_type === 'energy') {
            // Energy data is already in usage/1000L format
            usageResults = await getEnergyUsage(uploadId);
        }

        // Store usage results
        await storeUsageResults(uploadId, upload.month, upload.year, usageResults);

        // ============ Tầng 2: Calculate Ranking ============
        let ranking = null;
        let rankingConfigId = configId;

        if (!rankingConfigId) {
            // Auto-find config by year
            const { data: yearConfig } = await supabase
                .from('ranking_configs')
                .select('id')
                .eq('year', upload.year)
                .order('is_default', { ascending: false })
                .limit(1)
                .single();

            rankingConfigId = yearConfig?.id || '00000000-0000-0000-0000-000000000001';
        }

        if (usageResults.length > 0) {
            ranking = await calculateRanking(
                uploadId,
                rankingConfigId,
                upload.month,
                upload.year
            );
        }

        return NextResponse.json({
            success: true,
            uploadId,
            fileType: upload.file_type,
            usageCount: usageResults.length,
            ranking: ranking ? {
                configId: rankingConfigId,
                breweryCount: ranking.length,
                top5: ranking.slice(0, 5).map(s => ({
                    brewery: s.breweryId,
                    totalScore: Math.round(s.totalScore * 100) / 100,
                    rank: s.rank,
                })),
            } : null,
        });
    } catch (error) {
        console.error('Calculate error:', error);
        return NextResponse.json({
            error: `Server error: ${error instanceof Error ? error.message : 'Unknown'}`
        }, { status: 500 });
    }
}

/**
 * GET /api/calculate?uploadId=xxx
 * Get usage + ranking results for an upload
 */
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const uploadId = searchParams.get('uploadId');

    if (!uploadId) {
        // Return all uploads with their status
        const { data: uploads } = await supabase
            .from('dm_uploads')
            .select('*')
            .order('uploaded_at', { ascending: false });

        return NextResponse.json({ uploads: uploads || [] });
    }

    // Get usage data
    const { data: usage } = await supabase
        .from('nvl_usage')
        .select('*')
        .eq('upload_id', uploadId)
        .order('brewery_id');

    // Get ranking summary
    const { data: summary } = await supabase
        .from('brewery_kpi_summary')
        .select('*')
        .eq('upload_id', uploadId)
        .order('rank');

    // Get detailed scores
    const { data: scores } = await supabase
        .from('kpi_scores')
        .select('*')
        .eq('upload_id', uploadId);

    return NextResponse.json({
        usage: usage || [],
        summary: summary || [],
        scores: scores || [],
    });
}
