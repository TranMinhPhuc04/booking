<?php

namespace App\Http\Controllers\Api\Therapist;

use App\Http\Requests\Therapist\TherapistRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\AdminService;
use PhpParser\Node\Stmt\TryCatch;

class TherapistController extends Controller
{
    // Ensure all functions are properly closed
    public function getTherapist(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->getTherapistByCondition($request);

        return response()->json($Therapists);
    }

  public function getTherapist2(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->getTherapistByCondition2($request);

        return response()->json($Therapists);
    }


    public function show(string $id)
    {
        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->getTherapistById($id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Therapist not found'], 404);
        }

        return response()->json($Therapist);
    }
	    public function getbytypetherapist(string $type)
    {
        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->getbytypetherapist($type);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Therapist not found'], 404);
        }

        return response()->json($Therapist);
    }


    protected function validateTherapistData(Request $request, $isUpdate = false)
    {
        $rules = [];

        if ($isUpdate) {
            foreach ($rules as $key => $value) {
                $rules[$key] = str_replace('required', 'nullable', $value);
            }
        }

        return $request->validate($rules);
    }
    public function store(Request $request)
    {
        try {
            $TherapistsService = new AdminService();
            $Therapist = $TherapistsService->storeTherapist($request->all());

            return response()->json($Therapist, 201);
        } catch (\Throwable $th) {
            Log::error("Error creating therapist2: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }

    public function update(Request $request, string $id)
    {
      //  $validatedData
       //     = $this->validateTherapistData($request, true);

        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->updateTherapist($request->all(), $id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to update Therapist'], 400);
        }

        return response()->json($Therapist);
    }




    public function setAvailabilityTime(Request $request, string $id)
    {
        try {
            // Kiểm tra nếu request không có 'availability'
            if (!$request->has('availability')) {
                return response()->json([
                    'error' => 'Validation failed',
                    'details' => ['availability' => ['The availability field is required.']]
                ], 422);
            }
            $TherapistsService = new AdminService();
            $Therapist = $TherapistsService->setAvailabilityTime($request->all(), $id);


            if (isset($Therapist['error'])) {
                return response()->json(['error' => 'Failed to update Therapist'], 400);
            }

            return response()->json($Therapist);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'An unexpected error occurred',
                'message' => $e->getMessage(),
            ], 500);
        }
    }



    public function getAvailabilityTime(Request $request, string $id)
    {


        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->getAvailabilityTime($id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to update Therapist'], 400);
        }

        return response()->json($Therapist);
    }

       public function getBusySlots(Request $request , string $id)
    {


        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->getBusySlots($request, $id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to update Therapist'], 400);
        }

        return response()->json($Therapist);
    }





    public function getAvailableTherapistsByBookingId($id)
    {


        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->getAvailableTherapistsByBookingId($id);
        return response()->json($Therapist);
    }

	  public function getAvailableTherapistsByConditions(Request $request)
    {
        try {
            $TherapistsService = new AdminService();
            $Therapist = $TherapistsService->getAvailableTherapistsByConditions($request->all());

            return response()->json($Therapist);
        } catch (\Throwable $th) {
            Log::error("Error creating therapist2: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }



  public function setAvailabilityTimeByDate(Request $request, string $id)
    {

        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->setAvailabilityTimeByDate($request->all(), $id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to update Therapist'], 400);
        }
        return response()->json($Therapist);
    }
public function getAvailabilityTimeByDate(Request $request, string $id)
{
    $date = $request->query('date'); // hoặc $request->get('date')

    $service = new AdminService();
    $result = $service->getAvailabilityTimeByDate($id, $date);

    if (isset($result['error'])) {
        return response()->json(['error' => 'Failed to fetch data'], 400);
    }

    return response()->json($result);
}



    public function destroy(string $id)
    {
        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->deleteTherapist($id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to delete Therapist'], 400);
        }

        return response()->json(['message' => 'Therapist deleted successfully'], 200);
    }
	  public function postDeleteAvailabilityTimeByDate(Request $request, string $id)
    {

        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->postDeleteAvailabilityTimeByDate($request->all(), $id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to update Therapist'], 400);
        }
        return response()->json($Therapist);
    }
    public function therapistsBookings(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->therapistsBookings($request);

        return response()->json($Therapists);
    }

    public function getTherapistBookingsByTimeRange(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->getTherapistBookingsByTimeRange($request);

        return response()->json($Therapists);
    }

    public function getListTherapistsPaginated(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->getListTherapistsPaginated($request);

        return response()->json($Therapists);
    }

    // Therapist Busy Times Methods
    public function getBusyTimes(Request $request)
    {
        try {
            $TherapistsService = new AdminService();
            $result = $TherapistsService->getTherapistBusyTimes($request);
            return response()->json($result);
        } catch (\Throwable $th) {
            Log::error("Error fetching therapist busy times: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }

    public function getBusyTime(string $id)
    {
        try {
            $TherapistsService = new AdminService();
            $result = $TherapistsService->getTherapistBusyTimeById($id);
            return response()->json($result);
        } catch (\Throwable $th) {
            Log::error("Error fetching therapist busy time: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }

    public function getBusyTimesByTherapist(Request $request, string $therapistId)
    {
        try {
            $TherapistsService = new AdminService();
            $result = $TherapistsService->getTherapistBusyTimesByTherapist($request, $therapistId);
            return response()->json($result);
        } catch (\Throwable $th) {
            Log::error("Error fetching therapist busy times by therapist: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }

    public function storeBusyTime(Request $request)
    {
        try {
            $TherapistsService = new AdminService();
            $result = $TherapistsService->storeTherapistBusyTime($request->all());
            return response()->json($result, $result['code'] ?? 201);
        } catch (\Throwable $th) {
            Log::error("Error creating therapist busy time: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }

    public function updateBusyTime(Request $request, string $id)
    {
        try {
            $TherapistsService = new AdminService();
            $result = $TherapistsService->updateTherapistBusyTime($request->all(), $id);
            return response()->json($result);
        } catch (\Throwable $th) {
            Log::error("Error updating therapist busy time: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }

    public function deleteBusyTime(string $id)
    {
        try {
            $TherapistsService = new AdminService();
            $result = $TherapistsService->deleteTherapistBusyTime($id);
            return response()->json($result);
        } catch (\Throwable $th) {
            Log::error("Error deleting therapist busy time: " . $th->getMessage());
            return response()->json([
                'error' => $th->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy busy times theo location, service và date
     * Filter ra busy time của tất cả thợ trong location và có service trong ngày cụ thể
     */
    public function getBusyTimesByLocationAndService(Request $request)
    {
        try {
            $TherapistsService = new AdminService();
            $result = $TherapistsService->getTherapistBusyTimesByLocationAndService($request);
            
            // AdminService::get() trả về array response từ admin-service
            // Response có format: { "status": "success", "data": [...] }
            if (isset($result['status']) && $result['status'] === 'error') {
                return response()->json($result, 500);
            }
            
            return response()->json($result, 200);
        } catch (\Throwable $th) {
            Log::error("Error fetching therapist busy times by location and service: " . $th->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => $th->getMessage()
            ], 500);
        }
    }

}
