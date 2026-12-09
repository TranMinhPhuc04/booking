<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\ImageUploadService;
use Illuminate\Validation\ValidationException;

class UploadController extends Controller
{
    public function upload(Request $request)
    {
        try {
            // Cho phép upload 1 file (image) hoặc nhiều file (files[])
            $request->validate([
                'image'   => 'sometimes|file|image|max:15120',
                'files'   => 'sometimes|array',
                'files.*' => 'file|image|max:15120',
                'folder'  => 'sometimes|string|max:100'
            ]);

            $folder = $request->input('folder', 'uploads');
            $uploader = app(ImageUploadService::class);

            $uploaded = [];

            // Mảng files[]
            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $file) {
                    if ($file->isValid()) {
                        $uploaded[] = $uploader->uploadFile($file, $folder);
                    }
                }
            }

            // File đơn image
            if ($request->hasFile('image')) {
                $file = $request->file('image');
                if ($file->isValid()) {
                    $uploaded[] = $uploader->uploadFile($file, $folder);
                }
            }

            if (empty($uploaded)) {
                return response()->json([
                    'message' => 'Không có file hợp lệ để upload'
                ], 400);
            }

            return response()->json([
                'message' => 'Upload thành công',
                'urls'    => $uploaded,
                'folder'  => $folder,
            ], 200, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation error',
                'errors'  => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Upload thất bại',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }
}
