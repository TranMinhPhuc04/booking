<?php
// app/Http/Controllers/Api/ConsentFormController.ph
namespace App\Http\Controllers\Api\ConsentForm;

use App\Http\Controllers\Controller;
use App\Models\ConsentForm;
use Illuminate\Support\Facades\DB;
use App\Models\QuizQuestion;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;
use Eds\EdsPackage\Models\Tenant;

class ConsentFormController extends Controller
{
    /**
     * Lấy company_id từ tenant header X-Tenant-ID
     */
    private function getCompanyIdForTenant(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');
        
        if (!$tenantId) {
            // Fallback về tenant hiện tại nếu không có header
            $tenant = Tenant::current();
            if (!$tenant) {
                return null;
            }
            return $tenant->company_id;
        }
        
        
        // Sử dụng connection landlord để query tenant (tenants table nằm trong landlord DB)
        $tenant = Tenant::withoutGlobalScopes()->find($tenantId);
        if (!$tenant) {
            return null;
        }
        
        return $tenant->company_id;
    }

    // GET /api/consent-forms
    public function index(Request $request)
    {
        $companyId = $this->getCompanyIdForTenant($request);
        
        if (!$companyId) {
            return response()->json([], 200);
        }
        
        $forms = ConsentForm::with('quizQuestions')
            ->where('company_id', $companyId)
            ->get();
            
        return response()->json($forms, 200);
    }

    // POST /api/consent-forms
    public function store(Request $r)
    {
        $data = $r->validate([
            'company_id'           => 'nullable|string',
            'name'                 => 'required|string|max:255',
            'description'          => 'nullable|string',
            'favorite'             => 'sometimes|boolean',
            'questions'            => 'sometimes|array',
            'questions.*.question' => 'required_with:questions|string',
            'questions.*.question_type' => 'required_with:questions|string',
            'questions.*.options'  => 'nullable|array',
            'questions.*.status'   => 'required_with:questions|in:active,inactive',
            'questions.*.position' => 'nullable|integer|min:0',
            'questions.*.note'     => 'nullable|string',
            'questions.*.is_required' => 'sometimes|boolean',
        ]);

        // Nếu không có company_id, lấy company_id từ tenant header
        $companyId = $data['company_id'] ?? null;
        if (!$companyId) {
            $companyId = $this->getCompanyIdForTenant($r);
        } else {
            // Kiểm tra company_id có khớp với tenant từ header không
            $tenantCompanyId = $this->getCompanyIdForTenant($r);
            if ($tenantCompanyId && $companyId !== $tenantCompanyId) {
                return response()->json([
                    'error' => 'Company does not belong to current tenant'
                ], 403);
            }
        }

        $form = ConsentForm::create([
            'company_id'  => $companyId,
            'name'        => $data['name'],
            'description' => $data['description'] ?? null,
            'favorite'    => isset($data['favorite']) ? (bool) $data['favorite'] : false,
        ]);


        // Tạo questions nếu có
        if (!empty($data['questions'])) {
            foreach ($data['questions'] as $q) {
                $requiredFlag = isset($q['is_required'])
                    ? filter_var($q['is_required'], FILTER_VALIDATE_BOOLEAN)
                    : true;

                $form->quizQuestions()->create([
                    'company_id'      => $companyId,
                    'consent_form_id' => $form->id,
                    'question'        => $q['question'],
                    'question_type'   => $q['question_type'],
                    'options'         => $q['options'] ?? [],
                    'status'          => $q['status'],
                    'position'        => $q['position'] ?? (QuizQuestion::max('position') + 1),
                    'note'            => $q['note'] ?? null,
                    'is_required'     => $requiredFlag,
                ]);
            }
        }

        return response()->json($form->load('quizQuestions'), 201);
    }

    // GET /api/consent-forms/{id}
    public function show(Request $request, $id)
    {
        $form = ConsentForm::with('quizQuestions')->findOrFail($id);
        
        $companyId = $this->getCompanyIdForTenant($request);
        if ($companyId && $form->company_id !== $companyId) {
            return response()->json([
                'error' => 'Consent form not found or access denied'
            ], 404);
        }
        
        return response()->json($form, 200);
    }

    // PUT /api/consent-forms/{id}
 public function update(Request $r, $id)
{
    // 1. Lấy form hiện tại cùng với các quizQuestions load sẵn
    $form = ConsentForm::with('quizQuestions')->findOrFail($id);
    
    // Kiểm tra tenant
    $companyId = $this->getCompanyIdForTenant($r);
    if ($companyId && $form->company_id !== $companyId) {
        return response()->json([
            'error' => 'Consent form not found or access denied'
        ], 404);
    }

    // 2. Validate bao gồm is_required
    $data = $r->validate([
        'company_id'               => ['sometimes','nullable','string'],
        'name'                     => ['sometimes','required','string','max:255'],
        'description'              => ['sometimes','nullable','string'],
        'favorite'                 => ['sometimes','boolean'],
        'questions'                => ['sometimes','array'],
        'questions.*.id'           => ['sometimes','uuid','exists:quiz_questions,id'],
        'questions.*.question'     => ['required_without:questions.*.id','string'],
        'questions.*.question_type'=> ['required_with:questions.*.question','string'],
        'questions.*.options'      => ['nullable','array'],
        'questions.*.status'       => ['required_with:questions.*.question','in:active,inactive'],
        'questions.*.position'     => ['nullable','integer','min:0'],
        'questions.*.note'         => ['nullable','string'],
        'questions.*.is_required'  => ['sometimes','boolean'],
    ]);

    // Nếu không có company_id, lấy company_id từ tenant header
    $companyId = $data['company_id'] ?? null;
    if (!$companyId) {
        $companyId = $this->getCompanyIdForTenant($r);
        if (!$companyId) {
            // Nếu không có company_id từ tenant, giữ nguyên company_id hiện tại
            $companyId = $form->company_id;
        }
    } else {
        // Kiểm tra company_id có khớp với tenant từ header không
        $tenantCompanyId = $this->getCompanyIdForTenant($r);
        if ($tenantCompanyId && $companyId !== $tenantCompanyId) {
            return response()->json([
                'error' => 'Company does not belong to current tenant'
            ], 403);
        }
    }

    // 3. Thực hiện trong transaction
    DB::transaction(function() use ($form, $data, $companyId) {
        // 3.1 Cập nhật chính ConsentForm
        $form->update([
            'company_id'  => $companyId,
            'name'        => $data['name']        ?? $form->name,
            'description' => $data['description'] ?? $form->description,
            'favorite'    => array_key_exists('favorite', $data) ? (bool) $data['favorite'] : $form->favorite,
        ]);


        // 3.2 Xử lý nested questions nếu có
        if (!empty($data['questions'])) {
            foreach ($data['questions'] as $q) {
                // Chuẩn hoá giá trị boolean
                $requiredFlag = isset($q['is_required'])
                    ? filter_var($q['is_required'], FILTER_VALIDATE_BOOLEAN)
                    : true;

                if (isset($q['id'])) {
                    // Update question đã tồn tại
                    $qq = QuizQuestion::where('consent_form_id', $form->id)
                                      ->findOrFail($q['id']);
                    $qq->update([
                        'question'      => $q['question']      ?? $qq->question,
                        'question_type' => $q['question_type'] ?? $qq->question_type,
                        'options'       => $q['options']       ?? $qq->options,
                        'status'        => $q['status']        ?? $qq->status,
                        'position'      => $q['position']      ?? $qq->position,
                        'note'          => $q['note']          ?? $qq->note,
                        'is_required'   => $requiredFlag,
                    ]);
                } else {
                    // Tạo mới question
                    $form->quizQuestions()->create([
                        'company_id'      => $companyId,
                        'consent_form_id' => $form->id,
                        'question'        => $q['question'],
                        'question_type'   => $q['question_type'],
                        'options'         => $q['options'] ?? [],
                        'status'          => $q['status'],
                        'position'        => $q['position'] ?? (QuizQuestion::max('position') + 1),
                        'note'            => $q['note'] ?? null,
                        'is_required'     => $requiredFlag,
                    ]);
                }
            }
        }
    });

    // 4. Trả về form kèm danh sách quizQuestions mới nhất
    return response()->json(
        $form->load(['quizQuestions' => function($q) {
            $q->orderBy('position','asc');
        }]),
        Response::HTTP_OK
    );
}


    // POST /api/consent-forms/{id}/save-answers
    public function saveAnswers(Request $request, $id)
    {
        $form = ConsentForm::findOrFail($id);
        
        $companyId = $this->getCompanyIdForTenant($request);
        if ($companyId && $form->company_id !== $companyId) {
            return response()->json([
                'error' => 'Consent form not found or access denied'
            ], 404);
        }
        
        $data = $request->validate([
            'booking_id' => 'required|string',
            'role_view' => 'sometimes|string|in:admin,sale,therapist',
            'answers' => 'required|array',
            'answers.*.question_id' => 'required|uuid|exists:quiz_questions,id',
            'answers.*.answer' => 'required|string',
            'answers.*.answer_type' => 'nullable|string',
        ]);

        try {
            DB::transaction(function() use ($form, $data) {
                // Lưu câu trả lời vào bảng consent_form_answers
                foreach ($data['answers'] as $answer) {
                    DB::table('consent_form_answers')->updateOrInsert(
                        [
                            'consent_form_id' => $form->id,
                            'question_id' => $answer['question_id'],
                            'booking_id' => $data['booking_id'],
                            'role_view' => $data['role_view'] ?? 'admin',
                        ],
                        [
                            'id' => \Illuminate\Support\Str::uuid(),
                            'answer' => $answer['answer'],
                            'answer_type' => $answer['answer_type'] ?? 'text',
                            'is_submitted' => false,
                            'submitted_at' => null,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]
                    );
                }
            });

            return response()->json([
                'message' => 'Answers saved successfully',
                'form_id' => $form->id,
                'booking_id' => $data['booking_id'],
                'role_view' => $data['role_view'] ?? 'admin',
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to save answers',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // GET /api/consent-forms/{id}/answers/{bookingId}
    public function getAnswers(Request $request, $id, $bookingId)
    {
        $form = ConsentForm::findOrFail($id);
        
        $companyId = $this->getCompanyIdForTenant($request);
        if ($companyId && $form->company_id !== $companyId) {
            return response()->json([
                'error' => 'Consent form not found or access denied'
            ], 404);
        }
        
        // Lấy role từ query parameter (mặc định: không lọc theo role_view)
        $userRole = $request->query('role', 'therapist');
        $roleView = $request->query('role_view');

        $query = DB::table('consent_form_answers')
            ->where('consent_form_id', $form->id)
            ->where('booking_id', $bookingId);

        if (!empty($roleView)) {
            $query->where('role_view', $roleView);
        }

        $answers = $query->get();

        // Check trạng thái submit
        $isSubmitted = $answers->contains('is_submitted', true);
        $submittedAt = optional($answers->firstWhere('submitted_at', '!=', null))->submitted_at;

        return response()->json([
            'form_id' => $form->id,
            'booking_id' => $bookingId,
            'role_view' => $roleView ?? 'all',
            'is_submitted' => (bool) $isSubmitted,
            'submitted_at' => $submittedAt,
            'answers' => $answers
        ], 200);
    }

    // POST /api/consent-forms/{id}/submit
    public function submitForm(Request $request, $id)
    {
        $form = ConsentForm::findOrFail($id);
        
        $companyId = $this->getCompanyIdForTenant($request);
        if ($companyId && $form->company_id !== $companyId) {
            return response()->json([
                'error' => 'Consent form not found or access denied'
            ], 404);
        }
        
        $data = $request->validate([
            'booking_id' => 'required|string',
        ]);

        try {
            DB::transaction(function() use ($form, $data) {
                // Đánh dấu tất cả answers của booking này là đã submit
                DB::table('consent_form_answers')
                    ->where('consent_form_id', $form->id)
                    ->where('booking_id', $data['booking_id'])
                    ->update([
                        'is_submitted' => true,
                        'submitted_at' => now(),
                        'updated_at' => now(),
                    ]);
            });

            return response()->json([
                'message' => 'Consent form submitted successfully',
                'form_id' => $form->id,
                'booking_id' => $data['booking_id'],
                'submitted_at' => now()->toISOString(),
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to submit consent form',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // GET /api/consent-forms/{id}/status/{bookingId}
    public function getStatus(Request $request, $id, $bookingId)
    {
        $form = ConsentForm::findOrFail($id);
        
        $companyId = $this->getCompanyIdForTenant($request);
        if ($companyId && $form->company_id !== $companyId) {
            return response()->json([
                'error' => 'Consent form not found or access denied'
            ], 404);
        }
        // Không lọc theo role_view, tính submit nếu bất kỳ answer nào đã submit
        $answers = DB::table('consent_form_answers')
            ->where('consent_form_id', $form->id)
            ->where('booking_id', $bookingId)
            ->get();

        $isSubmitted = $answers->contains('is_submitted', true);
        $submittedAt = optional($answers->whereNotNull('submitted_at')->sortByDesc('submitted_at')->first())->submitted_at;

        return response()->json([
            'form_id' => $form->id,
            'booking_id' => $bookingId,
            'is_submitted' => $isSubmitted,
            'submitted_at' => $submittedAt,
            'status' => $isSubmitted ? 'submitted' : 'not_submitted'
        ], 200);
    }

    // GET /api/consent-forms/status/bulk/{bookingId}
    public function getBulkStatus(Request $request, $bookingId)
    {
        $formIds = $request->query('form_ids', []); // Array of form IDs
        
        if (empty($formIds)) {
            return response()->json([
                'message' => 'form_ids parameter is required',
                'booking_id' => $bookingId
            ], 400);
        }

        $statuses = [];
        
        // Kiểm tra tất cả form_ids có thuộc tenant hiện tại không
        $companyId = $this->getCompanyIdForTenant($request);
        $validFormIds = ConsentForm::whereIn('id', $formIds)
            ->where('company_id', $companyId)
            ->pluck('id')
            ->toArray();
        
        if (empty($validFormIds)) {
            return response()->json([
                'message' => 'No valid consent forms found for current tenant',
                'booking_id' => $bookingId
            ], 404);
        }
        
        foreach ($validFormIds as $formId) {
            $answers = DB::table('consent_form_answers')
                ->where('consent_form_id', $formId)
                ->where('booking_id', $bookingId)
                ->get();

            $hasAnswers = $answers->isNotEmpty();
            $isSubmitted = $answers->contains('is_submitted', true);
            $submittedAt = optional($answers->whereNotNull('submitted_at')->sortByDesc('submitted_at')->first())->submitted_at;

            $statuses[] = [
                'form_id' => $formId,
                'is_submitted' => $isSubmitted,
                'submitted_at' => $submittedAt,
                'has_answers' => $hasAnswers,
                'status' => $isSubmitted ? 'submitted' : ($hasAnswers ? 'draft' : 'not_started')
            ];
        }

        return response()->json([
            'booking_id' => $bookingId,
            'forms_status' => $statuses,
            'summary' => [
                'total_forms' => count($validFormIds),
                'submitted_count' => collect($statuses)->where('is_submitted', true)->count(),
                'draft_count' => collect($statuses)->where('status', 'draft')->count(),
                'not_started_count' => collect($statuses)->where('status', 'not_started')->count(),
            ]
        ], 200);
    }

    // GET /api/consent-forms/service-booking/{serviceBookingId}
    public function getByServiceBooking(Request $request, $serviceBookingId)
    {
        try {
            // Lấy service booking để lấy booking_id
            $serviceBooking = DB::table('service_bookings')
                ->where('id', $serviceBookingId)
                ->first();

            if (!$serviceBooking) {
                return response()->json([
                    'message' => 'Service booking not found',
                    'service_booking_id' => $serviceBookingId
                ], 404);
            }

            // Lấy service để lấy service_group_id
            $service = DB::table('services')
                ->where('id', $serviceBooking->service_id)
                ->first();

            if (!$service) {
                return response()->json([
                    'message' => 'Service not found',
                    'service_id' => $serviceBooking->service_id
                ], 404);
            }

            // Lấy service group để lấy consent_form_id
            $serviceGroup = DB::table('service_groups')
                ->where('id', $service->service_group_id)
                ->first();

            if (!$serviceGroup || !$serviceGroup->consent_form_id) {
                return response()->json([
                    'message' => 'No consent form assigned to this service',
                    'service_booking_id' => $serviceBookingId,
                    'service_id' => $service->id,
                    'service_group_id' => $service->service_group_id,
                    'consent_form' => null
                ], 200);
            }

            // Lấy consent form với questions
            $consentForm = ConsentForm::with(['quizQuestions' => function($q) {
                $q->where('status', 'active')->orderBy('position', 'asc');
            }])->find($serviceGroup->consent_form_id);

            if (!$consentForm) {
                return response()->json([
                    'message' => 'Consent form not found',
                    'consent_form_id' => $serviceGroup->consent_form_id
                ], 404);
            }
            
            // Kiểm tra tenant
            $companyId = $this->getCompanyIdForTenant($request);
            if ($companyId && $consentForm->company_id !== $companyId) {
                return response()->json([
                    'error' => 'Consent form not found or access denied'
                ], 404);
            }

            // Lấy answers đã có (nếu có)
            $existingAnswers = DB::table('consent_form_answers')
                ->where('consent_form_id', $consentForm->id)
                ->where('booking_id', $serviceBooking->booking_id)
                ->get()
                ->keyBy('question_id');

            // Kiểm tra trạng thái submit
            $isSubmitted = $existingAnswers->contains('is_submitted', true);
            $submittedAt = optional($existingAnswers->whereNotNull('submitted_at')->sortByDesc('submitted_at')->first())->submitted_at;

            // Format response
            $response = [
                'service_booking_id' => $serviceBookingId,
                'booking_id' => $serviceBooking->booking_id,
                'service_id' => $service->id,
                'service_group_id' => $service->service_group_id,
                'consent_form' => $consentForm,
                'status' => [
                    'is_submitted' => $isSubmitted,
                    'submitted_at' => $submittedAt,
                    'has_answers' => $existingAnswers->isNotEmpty(),
                    'status' => $isSubmitted ? 'submitted' : ($existingAnswers->isNotEmpty() ? 'draft' : 'not_started')
                ],
                'existing_answers' => $existingAnswers->values()
            ];

            return response()->json($response, 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to get consent form',
                'error' => $e->getMessage(),
                'service_booking_id' => $serviceBookingId
            ], 500);
        }
    }

    // DELETE /api/consent-forms/{id}
    public function destroy(Request $request, $id)
    {
        $form = ConsentForm::findOrFail($id);
        
        $companyId = $this->getCompanyIdForTenant($request);
        if ($companyId && $form->company_id !== $companyId) {
            return response()->json([
                'error' => 'Consent form not found or access denied'
            ], 404);
        }
        
        $form->delete();
        return response()->json(null, 204);
    }
}
