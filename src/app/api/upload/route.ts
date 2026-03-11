import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { detectFileType, parseNVLFile, parseEnergyFile } from '@/lib/excel-parser';

export const config = {
    api: {
        bodyParser: false,
    },
};

/**
 * Auto-insert missing brewery IDs into breweries table
 */
async function ensureBreweriesExist(breweryIds: string[]) {
    const uniqueIds = [...new Set(breweryIds)];

    // Get existing breweries
    const { data: existing } = await supabase
        .from('breweries')
        .select('id')
        .in('id', uniqueIds);

    const existingIds = new Set((existing || []).map((b) => b.id));
    const missingIds = uniqueIds.filter((id) => !existingIds.has(id));

    if (missingIds.length > 0) {
        const newBreweries = missingIds.map((id) => ({
            id,
            name: `Bia Sài Gòn - ${id}`,
            ownership_ratio: 100,
        }));

        await supabase.from('breweries').upsert(newBreweries, { onConflict: 'id' });
        console.log('Auto-inserted breweries:', missingIds);
    }
}

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // Read file buffer
        const buffer = await file.arrayBuffer();

        // Auto-detect file type
        const fileType = detectFileType(buffer);

        if (fileType === 'unknown') {
            return NextResponse.json({
                error: 'Không nhận dạng được loại file. Hỗ trợ: DM_nguyenvatlieu (11 cột) hoặc DM_nangluong_quydoi_lager (5 cột)',
            }, { status: 400 });
        }

        // Upload original file to Supabase Storage
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const storagePath = `${timestamp}_${file.name}`;

        const { error: storageError } = await supabase.storage
            .from('excel-uploads')
            .upload(storagePath, buffer, {
                contentType: file.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });

        if (storageError) {
            console.error('Storage error:', storageError);
        }

        const { data: publicUrl } = supabase.storage
            .from('excel-uploads')
            .getPublicUrl(storagePath);

        if (fileType === 'nvl') {
            return await handleNVLUpload(buffer, file.name, publicUrl.publicUrl);
        } else {
            return await handleEnergyUpload(buffer, file.name, publicUrl.publicUrl);
        }
    } catch (error) {
        console.error('Upload error:', error);
        return NextResponse.json({
            error: `Server error: ${error instanceof Error ? error.message : 'Unknown'}`
        }, { status: 500 });
    }
}

async function handleNVLUpload(buffer: ArrayBuffer, filename: string, fileUrl: string) {
    const result = parseNVLFile(buffer);

    if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const { data } = result;
    if (data.length === 0) {
        return NextResponse.json({ error: 'File rỗng' }, { status: 400 });
    }

    // Get month/year from first row
    const month = data[0].month;
    const year = data[0].year;

    // Auto-insert missing breweries
    await ensureBreweriesExist(data.map(r => r.breweryId));

    // Create upload record
    const { data: upload, error: uploadError } = await supabase
        .from('dm_uploads')
        .insert({
            filename,
            file_type: 'nvl',
            month,
            year,
            row_count: data.length,
            file_url: fileUrl,
        })
        .select()
        .single();

    if (uploadError) {
        return NextResponse.json({ error: `DB error: ${uploadError.message}` }, { status: 500 });
    }

    // Batch insert dm_data (chunks of 500)
    const BATCH_SIZE = 500;
    for (let i = 0; i < data.length; i += BATCH_SIZE) {
        const batch = data.slice(i, i + BATCH_SIZE).map((row) => ({
            upload_id: upload.id,
            month: row.month,
            year: row.year,
            brewery_id: row.breweryId,
            beer_code: row.beerCode,
            beer_name: row.beerName,
            nvl_group_name: row.nvlGroupName,
            nvl_group_code: row.nvlGroupCode,
            dinh_muc: row.dinhMuc,
            san_luong: row.sanLuong,
            gia_thanh: row.giaThanh,
            don_gia_tb: row.donGiaTB,
        }));

        const { error: insertError } = await supabase.from('dm_data').insert(batch);
        if (insertError) {
            return NextResponse.json({ error: `Insert error batch ${i}: ${insertError.message}` }, { status: 500 });
        }
    }

    return NextResponse.json({
        success: true,
        fileType: 'nvl',
        uploadId: upload.id,
        filename,
        month,
        year,
        rowCount: data.length,
        preview: data.slice(0, 10),
    });
}

async function handleEnergyUpload(buffer: ArrayBuffer, filename: string, fileUrl: string) {
    const result = parseEnergyFile(buffer);

    if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const { data } = result;
    if (data.length === 0) {
        return NextResponse.json({ error: 'File rỗng' }, { status: 400 });
    }

    // Get month from first row (energy file has no year column, assume current year)
    const month = data[0].month;
    const year = new Date().getFullYear();

    // Auto-insert missing breweries
    await ensureBreweriesExist(data.map(r => r.breweryId));

    // Create upload record
    const { data: upload, error: uploadError } = await supabase
        .from('dm_uploads')
        .insert({
            filename,
            file_type: 'energy',
            month,
            year,
            row_count: data.length,
            file_url: fileUrl,
        })
        .select()
        .single();

    if (uploadError) {
        return NextResponse.json({ error: `DB error: ${uploadError.message}` }, { status: 500 });
    }

    // Insert energy_data
    const energyRows = data.map((row) => ({
        upload_id: upload.id,
        month: row.month,
        brewery_id: row.breweryId,
        energy_code: row.energyCode,
        energy_name: row.energyName,
        dinh_muc: row.dinhMuc,
    }));

    const { error: insertError } = await supabase.from('energy_data').insert(energyRows);
    if (insertError) {
        return NextResponse.json({ error: `Insert error: ${insertError.message}` }, { status: 500 });
    }

    return NextResponse.json({
        success: true,
        fileType: 'energy',
        uploadId: upload.id,
        filename,
        month,
        year,
        rowCount: data.length,
        preview: data.slice(0, 10),
    });
}

/**
 * GET /api/upload
 * List all uploads
 */
export async function GET() {
    const { data: uploads, error } = await supabase
        .from('dm_uploads')
        .select('*')
        .order('uploaded_at', { ascending: false });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ uploads: uploads || [] });
}

/**
 * DELETE /api/upload
 * Delete an upload and all related data
 * Body: { uploadId: string } or { deleteAll: true }
 */
export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json();
        const { uploadId, deleteAll } = body;

        if (deleteAll) {
            // Delete ALL data
            await supabase.from('brewery_kpi_summary').delete().neq('id', '');
            await supabase.from('kpi_scores').delete().neq('id', '');
            await supabase.from('nvl_usage').delete().neq('id', '');
            await supabase.from('energy_data').delete().neq('id', '');
            await supabase.from('dm_data').delete().neq('id', '');
            await supabase.from('dm_uploads').delete().neq('id', '');

            return NextResponse.json({ success: true, message: 'Đã xóa toàn bộ dữ liệu' });
        }

        if (!uploadId) {
            return NextResponse.json({ error: 'uploadId or deleteAll required' }, { status: 400 });
        }

        // Get upload info for storage cleanup
        const { data: upload } = await supabase
            .from('dm_uploads')
            .select('*')
            .eq('id', uploadId)
            .single();

        if (!upload) {
            return NextResponse.json({ error: 'Upload not found' }, { status: 404 });
        }

        // Delete related data (cascade order)
        await supabase.from('brewery_kpi_summary').delete().eq('upload_id', uploadId);
        await supabase.from('kpi_scores').delete().eq('upload_id', uploadId);
        await supabase.from('nvl_usage').delete().eq('upload_id', uploadId);
        await supabase.from('energy_data').delete().eq('upload_id', uploadId);
        await supabase.from('dm_data').delete().eq('upload_id', uploadId);

        // Delete storage file
        if (upload.file_url) {
            const path = upload.file_url.split('/excel-uploads/')[1];
            if (path) {
                await supabase.storage.from('excel-uploads').remove([decodeURIComponent(path)]);
            }
        }

        // Delete upload record
        await supabase.from('dm_uploads').delete().eq('id', uploadId);

        return NextResponse.json({
            success: true,
            message: `Đã xóa: ${upload.filename}`,
            deletedUpload: upload,
        });
    } catch (error) {
        return NextResponse.json({
            error: `Server error: ${error instanceof Error ? error.message : 'Unknown'}`
        }, { status: 500 });
    }
}
