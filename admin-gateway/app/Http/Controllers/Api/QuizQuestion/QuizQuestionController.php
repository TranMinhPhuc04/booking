<?php

namespace App\Http\Controllers\Api\QuizQuestion;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;
use App\Models\QuizQuestion;
use App\Models\ConsentForm;
use App\Http\Resources\QuizQuestionResource;

class QuizQuestionController extends Controller
{
    /**
     * GET /api/quiz-questions
     */
    public function index(Request $request)
    {
        $query = QuizQuestion::query();

        if ($request->filled('consent_form_id')) {
            $query->where('consent_form_id', $request->consent_form_id);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $paginated = $query
            ->orderBy('position', 'asc')
            ->paginate(20);

        return QuizQuestionResource::collection($paginated);
    }

    /**
     * GET /api/quiz-questions/{id}
     */
    public function show(string $id)
    {
        $question = QuizQuestion::findOrFail($id);
        return new QuizQuestionResource($question);
    }

    /**
     * POST /api/quiz-questions
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'consent_form_id'      => ['required','uuid','exists:consent_forms,id'],
            'company_id'           => ['nullable','string'],
            'question'             => ['required','string'],
            'question_type'        => ['required','string'],
            'options'              => ['nullable','array'],
            'status'               => ['required','in:active,inactive'],
            'created_by_admin_id'  => ['required','uuid','exists:admins,id'],
            'position'             => ['nullable','integer','min:0'],
            'note'                 => ['nullable','string'],   // <-- bổ sung note
            'is_required'          => ['sometimes','boolean'],
            'role_type_view'       => ['sometimes','string','in:admin,sale,therapist'],
        ]);

        if (isset($data['options']) && is_string($data['options'])) {
            $data['options'] = json_decode($data['options'], true) ?: [];
        }

        // no-op: already using role_type_view

        if (!isset($data['position'])) {
            $data['position'] = (QuizQuestion::max('position') ?? 0) + 1;
        }

        try {
            $question = DB::transaction(fn() => QuizQuestion::create($data));

            return (new QuizQuestionResource($question))
                ->response()
                ->setStatusCode(Response::HTTP_CREATED);
        } catch (\Exception $e) {
            Log::error('QuizQuestion store error: '.$e->getMessage(), [
                'stack'   => $e->getTraceAsString(),
                'payload' => $data,
            ]);

            return response()->json([
                'message' => 'Failed to create quiz question.',
                'error'   => $e->getMessage(),
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }

    /**
     * PUT /api/quiz-questions/{id}
     */
    public function update(Request $request, string $id)
    {
        $question = QuizQuestion::findOrFail($id);

        $data = $request->validate([
            'consent_form_id'      => ['sometimes','uuid','exists:consent_forms,id'],
            'company_id'           => ['sometimes','nullable','string'],
            'question'             => ['sometimes','string'],
            'question_type'        => ['sometimes','string'],
            'options'              => ['sometimes','nullable','array'],
            'status'               => ['sometimes','in:active,inactive'],
            'created_by_admin_id'  => ['sometimes','uuid','exists:admins,id'],
            'position'             => ['sometimes','nullable','integer','min:0'],
            'note'                 => ['sometimes','nullable','string'], // <-- bổ sung note
            'is_required'          => ['sometimes','boolean'],
            'role_type_view'       => ['sometimes','string','in:admin,sale,therapist'],
        ]);

        if (isset($data['options']) && is_string($data['options'])) {
            $data['options'] = json_decode($data['options'], true) ?: [];
        }

        // no-op: already using role_type_view

        try {
            DB::transaction(fn() => $question->update($data));
            return new QuizQuestionResource($question);
        } catch (\Exception $e) {
            Log::error('QuizQuestion update error: '.$e->getMessage(), [
                'stack'   => $e->getTraceAsString(),
                'payload' => $data,
            ]);

            return response()->json([
                'message' => 'Failed to update quiz question.',
                'error'   => $e->getMessage(),
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }

    /**
     * DELETE /api/quiz-questions/{id}
     */
    public function destroy(string $id)
    {
        $question = QuizQuestion::findOrFail($id);

        DB::transaction(function() use ($question) {
            $deletedPos = $question->position;
            $question->delete();

            QuizQuestion::where('position', '>', $deletedPos)
                ->decrement('position');
        });

        return response()->noContent();
    }

    /**
     * POST /api/quiz-questions/reorder
     */
    public function reorder(Request $request)
    {
        $ids = $request->validate([
            'ids'   => ['required','array'],
            'ids.*' => ['required','exists:quiz_questions,id'],
        ])['ids'];

        DB::transaction(function() use ($ids) {
            foreach ($ids as $pos => $id) {
                QuizQuestion::where('id', $id)
                    ->update(['position' => $pos]);
            }
        });

        return response()->json(['message' => 'Reordered successfully'], 200);
    }

    /**
     * GET /api/quiz-questions/by-form/{formId}
     */
    public function questionsByForm(string $formId)
    {
        $form = ConsentForm::with(['questions' => function($q) {
            $q->orderBy('position', 'asc');
        }])->findOrFail($formId);

        return response()->json([
            'form'      => $form->name,
            'questions' => QuizQuestionResource::collection($form->questions),
        ]);
    }

    /**
     * POST /api/quiz-questions/import
     */
    public function import(Request $request)
    {
        $items = $request->all();
        if (!is_array($items)) {
            return response()->json([
                'message' => 'Payload must be an array of questions.'
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $created = DB::transaction(function () use ($items) {
                $out    = [];
                $maxPos = QuizQuestion::max('position') ?? 0;

                foreach ($items as $i => $item) {
                    $data = collect($item)->only([
                        'company_id',
                        'consent_form_id',
                        'question',
                        'question_type',
                        'options',
                        'status',
                        'created_by_admin_id',
                        'position',
                        'note',
                        'is_required',
                        'role_type_view',
                    ])->toArray();

                    foreach (['consent_form_id','question','question_type','status'] as $field) {
                        if (empty($data[$field])) {
                            throw new \Exception("Missing required field '{$field}' in item index {$i}");
                        }
                    }

                    if (isset($data['options']) && is_string($data['options'])) {
                        $data['options'] = json_decode($data['options'], true) ?: [];
                    }

                    // no-op: already using role_type_view

                    $data['is_required'] = isset($data['is_required'])
                        ? filter_var($data['is_required'], FILTER_VALIDATE_BOOLEAN)
                        : true;

                    if (!isset($data['position'])) {
                        $data['position'] = ++$maxPos;
                    }

                    $out[] = QuizQuestion::create($data);
                }

                return $out;
            });

            return response()->json([
                'message'   => 'Imported ' . count($created) . ' questions.',
                'questions' => QuizQuestionResource::collection($created),
            ], Response::HTTP_CREATED);

        } catch (\Exception $e) {
            Log::error('Bulk import QuizQuestion error: ' . $e->getMessage(), [
                'stack'   => $e->getTraceAsString(),
                'payload' => $items,
            ]);

            return response()->json([
                'message' => 'Failed bulk import: ' . $e->getMessage(),
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }
}
