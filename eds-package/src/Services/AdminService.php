<?php

namespace Eds\EdsPackage\Services;

use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminService extends BaseService
{

    public function __construct()
    {
                parent::__construct(config('eds-package.admin_base_uri'));

    }
 public function getAllRosters(Request $request)
    {
        try {
            $params = $request->all();
            $response = $this->get('rosters', $params);
            return [
                'message' => 'rosters_fetch_success',
                'data' => $response,
                'code' => 200,
            ];
        } catch (\Exception $e) {
            Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
            return [
                'error' => 'Failed to fetch rosters',
                'message' => $e->getMessage(),
                'data' => null,
                'code' => 9,
            ];
        }
    }

 public function getAllRosters2(Request $request)
    {
        try {
            $params = $request->all();
            $response = $this->get('rosters/index2', $params);
            return [
                'message' => 'rosters_fetch_success',
                'data' => $response,
                'code' => 200,
            ];
        } catch (\Exception $e) {
            Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
            return [
                'error' => 'Failed to fetch rosters',
                'message' => $e->getMessage(),
                'data' => null,
                'code' => 9,
            ];
        }
    }
 public function getAllRostersSummary(Request $request)
    {
        try {
            $params = $request->all();
            $response = $this->get('/v2/rosters/summary', $params);
            return [
                'message' => 'rosters_fetch_success',
                'data' => $response,
                'code' => 200,
            ];
        } catch (\Exception $e) {
            Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
            return [
                'error' => 'Failed to fetch rosters',
                'message' => $e->getMessage(),
                'data' => null,
                'code' => 9,
            ];
        }
    }
public function getAllRostersDetails(Request $request)
    {
        try {
            $params = $request->all();
            $response = $this->get('/v2/rosters/details', $params);
            return [
                'message' => 'rosters_fetch_success',
                'data' => $response,
                'code' => 200,
            ];
        } catch (\Exception $e) {
            Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
            return [
                'error' => 'Failed to fetch rosters',
                'message' => $e->getMessage(),
                'data' => null,
                'code' => 9,
            ];
        }
    }





 public function bookingId(Request $request)
    {
        try {

            $params = $request->all();
            $response = $this->get('rosters/bookingId', $params);
            return [

                'data' => $response,
 
            ];
        } catch (\Exception $e) {
            Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
            return [
                'error' => 'Failed to fetch rosters',
                'message' => $e->getMessage(),
                'data' => null,
                'code' => 9,
            ];
        }
    }


public function therapistsBookings(Request $request)
{
    try {
        $params   = $request->all();
        // sửa therapistsBookings => therapists/bookings
        $response = $this->get('bookingsByDateAndLocation', $params);

        return [
            'data' => $response,
        ];
    } catch (\Exception $e) {
        Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
        return [
            'error'   => 'Failed to fetch therapistsBookings',
            'message' => $e->getMessage(),
            'data'    => null,
            'code'    => 9,
        ];
    }
}

public function getTherapistBookingsByTimeRange(Request $request)
{
    try {
        $params   = $request->all();
        // sửa therapistsBookings => therapists/bookings
        $response = $this->get('getTherapistBookingsByTimeRange', $params);

        return [
            'data' => $response,
        ];
    } catch (\Exception $e) {
        Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
        return [
            'error'   => 'Failed to fetch getTherapistBookingsByTimeRange',
            'message' => $e->getMessage(),
            'data'    => null,
            'code'    => 9,
        ];
    }
}

    public function getRosterWeekView(Request $request)
    {
        Log::info('inside getRosterWeekView before try');
        try {
            $params = $request->all();
            $response = $this->get('rosters/week-view', $params);
            return [
                'message' => 'rosters_fetch_success',
                'data' => $response,
                'code' => 200,
            ];
        } catch (\Exception $e) {
            Log::error('internal_server_error:', [
                'exception' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
                'request_params' => $request->all(),
            ]);
            return [
                'error' => 'Failed to fetch rosters',
                'message' => $e->getMessage(),
                'data' => null,
                'code' => 9,
            ];
        }
    }

    // ------- New Roster v2 helpers -------
    public function getTherapistsAvailableByDate(Request $request)
    {
        $params = $request->all();
        return $this->get('v2/rosters/therapists-available', $params);
    }

    public function getServiceBookingsByTherapists(Request $request)
    {
        $params = $request->all();
        return $this->get('v2/rosters/service-bookings-by-therapists', $params);
    }

    public function getTotalRevenueByDate(Request $request)
    {
        $params = $request->all();
        return $this->get('v2/rosters/revenue-by-date', $params);
    }

    // THERAPIST
    public function getTherapists()
    {
        $response = $this->get('therapists');
        return [
            'message' => 'therapists_fetch_success',
            'data' => $response,

        ];
    }

    public function getTherapistById(string $id)
    {
        $response = $this->get("therapists/{$id}");
        return [
            'message' => 'therapist_fetch_success',
            'data' => $response,

        ];
    }
    public function getTherapistByCondition(Request $request, $page = 1, $perPage = 10)
    {
        $params = $request->all();
        
        // Add pagination parameters
        $params['page'] = $page;
        $params['per_page'] = $perPage;
        
        $response = $this->get('therapists', $params);
        return [
            'message' => 'therapist_fetch_success',
            'data' => $response,
        ];
    }
 public function getTherapistByCondition2(Request $request, $page = 1, $perPage = 10)
    {
        $params = $request->all();
        
        // Add pagination parameters
        $params['page'] = $page;
        $params['per_page'] = $perPage;
        
        $response = $this->get('therapists2', $params);
        return [
            'data' => $response,
        ];
    }
    public function getTenantByDomain()
    {

        $response = $this->get('tenant-by-domain');
        return [
            'message' => 'getTenantByDomain_fetch_success',
            'data' => $response,

        ];
    }
    public function updateTenantByDomain(array $data, string $id): array
    {
        $response = $this->put('updateTenantByDomain', $data, $id);

        return [
            'data' => $response,

        ];
    }


    public function storeTherapist(array $data)
    {
        try {
            $response = $this->post('therapists', $data);
            Log::info('API Response:', $response);

            if (!is_array($response) || empty($response)) {
                return [
                    'message' => 'Failed to create therapist',
                    'data' => ['error' => 'Empty or invalid response from API'],
                    'code' => 500,
                ];
            }

            if (isset($response['error'])) {
                return [
                    'message' => 'Failed to create therapist',
                    'data' => $response,
                    'code' => 500,
                ];
            }

            return [
                'message' => 'therapist_created_successfully',
                'data' => $response,
                'code' => 201,
            ];
        } catch (ConnectException $e) {
            return [
                'message' => 'Network error occurred',
                'data' => [
                    'error' => $e->getMessage(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ],
                'code' => 500,
            ];
        } catch (RequestException $e) {
            return [
                'message' => 'Request error occurred',
                'data' => [
                    'error' => $e->hasResponse() && $e->getResponse() ? (string) $e->getResponse()->getBody() : $e->getMessage(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ],
                'code' => 500,
            ];
        } catch (\Throwable $th) {
            Log::error("Error create therapist: " . $th->getMessage());
            return [
                'message' => 'Failed to create therapist',
                'data' => [
                    'error' => $th->getMessage(),
                    'file' => $th->getFile(),
                    'line' => $th->getLine(),
                    'trace' => $th->getTraceAsString(),
                ],
                'code' => 500,
            ];
        }
    }
    public function getAvailableTherapistsByConditions(array $data)
    {
        try {
            $response = $this->post('getAvailableTherapistsByConditions', $data);


            if (!is_array($response) || empty($response)) {
                return [
                    'message' => 'Failed to create therapist',
                    'data' => ['error' => 'Empty or invalid response from API'],
                    'code' => 500,
                ];
            }

            if (isset($response['error'])) {
                return [
                    'message' => 'Failed to create therapist',
                    'data' => $response,
                    'code' => 500,
                ];
            }

            return [
                'data' => $response,

            ];
        } catch (ConnectException $e) {
            return [
                'message' => 'Network error occurred',
                'data' => [
                    'error' => $e->getMessage(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ],
                'code' => 500,
            ];
        } catch (RequestException $e) {
            return [
                'message' => 'Request error occurred',
                'data' => [
                    'error' => $e->hasResponse() && $e->getResponse() ? (string) $e->getResponse()->getBody() : $e->getMessage(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ],
                'code' => 500,
            ];
        } catch (\Throwable $th) {
            Log::error("Error create therapist: " . $th->getMessage());
            return [
                'message' => 'Failed to create therapist',
                'data' => [
                    'error' => $th->getMessage(),
                    'file' => $th->getFile(),
                    'line' => $th->getLine(),
                    'trace' => $th->getTraceAsString(),
                ],
                'code' => 500,
            ];
        }
    }
    public function getServiceGroupsByLocationId($id, Request $request = null)
    {
        try {
            $params = $request ? $request->all() : (function () {
                $req = request();
                return $req ? $req->all() : [];
            })();
            $response = $this->get("getServiceGroupsByLocationId/{$id}", $params);

            return [
                'message' => 'getServiceGroupsByLocationId_fetch_success',
                'status_code' => 200,
                'service_group' => $response,
            ];
        } catch (\Exception $e) {

            return [
                'message' => 'getServiceGroupsByLocationId_fetch_failed',
                'status_code' => 500,
            ];
        }
    }
    public function updateTherapist(array $data, string $id): array
    {
        $response = $this->put('therapists', $data, $id);
        return [
            'message' => 'therapist_updated_successfully',
            'data' => $response,

        ];
    }
    public function getbytypetherapist($type)
    {
        try {
            $response = $this->get("getBytypeTherapist/{$type}");

            return [
                'key' => 'getBytypeTherapist_fetch_success',
                'status_code' => 200,
                'data' => $response,
            ];
        } catch (\Exception $e) {

            return [
                'message' => 'getbytypetherapist_fetch_failed',
                'status_code' => 500,
            ];
        }
    }
//Bussy time slot therapist 


                    // Show a specific service group
    public function getBusySlots(Request $request,$id)
    {
$params = $request->all();
        $response = $this->get("therapistsBusyTime-slots/{$id}",$params);
        return [
            'data' => $response,

        ];
    }





    public function getAvailabilityTime($id)
    {
        try {
            $response = $this->get("getAvailabilityTime/{$id}");

            return [
                'key' => 'getAvailabilityTime_fetch_success',
                'status_code' => 200,
                'data' => $response,
            ];
        } catch (\Exception $e) {

            return [
                'message' => 'getAvailabilityTime_fetch_failed',
                'status_code' => 500,
            ];
        }
    }
    public function setAvailabilityTime(array $data, string $id): array
    {
        $response = $this->put('setAvailabilityTime', $data, $id);

        return [
            'message' => 'setAvailabilityTime_updated_successfully',
            'data' => $response,

        ];
    }

    public function deleteTherapist(string $id)
    {
        $response = $this->delete('therapists', $id);
        return [
            'message' => 'therapist_deleted_successfully',
            'data' => $response,

        ];
    }


    public function getAllServiceGroups()
    {
        $response = $this->get('service-groups');
        return [
            'message' => 'service-groups_fetch_success',
            'data' => $response,

        ];
    }

    // Store a new service group
    public function storeServiceGroup(array $data)
    {

        $response = $this->post('service-groups', $data);
        return [
            'message' => 'service-groups_created_successfully',
            'data' => $response,
            'code' => 0


        ];
    }

    // Show a specific service group
    public function showServiceGroup($id)
    {
        $response = $this->get("service-groups/{$id}");
        return [
            'message' => 'service-groups_fetch_success',
            'data' => $response,

        ];
    }
    // Show a specific location by service group 
    public function showServiceGroupLocation($id)
    {
        $response = $this->get("service-groups/locations/{$id}");
        return [
      
            'data' => $response,

        ];
    }

    // Update an existing service group
    public function updateServiceGroup(array $data, $id)
    {
        $response = $this->put('service-groups', $data, $id);
        return [
            'message' => 'service-groups_updated_successfully',
            'data' => $response,

        ];
    }

    // Delete a service group
    public function deleteServiceGroup($id)
    {
        $response = $this->delete('service-groups', $id);
        return [
            'message' => 'service-groups_deleted_successfully',
            'data' => $response,

        ];
    }

    // AFTER CARES
    public function getAllAfterCares(Request $request = null)
    {
        $params = $request ? $request->all() : [];
 
        return  $this->get('after-cares', $params);
    }

    // Store a new after care
    public function storeAfterCare(array $data)
    {
   
        return $this->post('after-cares', $data);
    }

    // Show a specific after care
    public function showAfterCare($id)
    {
       
        return  $this->get("after-cares/{$id}");
    }

    // Update an existing after care
    public function updateAfterCare(array $data, $id)
    {
     
        return $this->put('after-cares', $data, $id);
    }

    // Delete an after care
    public function deleteAfterCare($id)
    {
 
        return  $this->delete('after-cares', $id);
    }

    // Get after care by slug (public route)
    public function showAfterCareBySlug($slug)
    {
       
        return $this->get("after-cares/slug/{$slug}");
    }





    // LOCATION
    public function getLocations(Request $request)
    {
        $params = $request->all();
        $response = $this->get('locations', $params);
        return [
            'message' => 'locations_fetch_success',
            'data' => $response,

        ];
    }


    public function getLocationById(string $id)
    {
        try {
            $response = $this->get('locations/' . $id);

            return [
                'message' => 'location_fetch_success',
                'data' => $response,
            ];
        } catch (\Exception $e) {
            Log::error("Failed to fetch location", [
                'id' => $id,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'message' => 'location_fetch_failed',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function getLocationBusinessHours(string $id, $request = null)
    {
        try {
            $queryParams = [];
            if ($request && $request->has('date')) {
                $queryParams['date'] = $request->input('date');
            }
            
            $url = 'locations/' . $id . '/business-hours';
            $response = $this->get($url, $queryParams);

            return [
                'message' => 'business_hours_fetch_success',
                'data' => $response,
            ];
        } catch (\Exception $e) {
            Log::error("Failed to fetch business hours", [
                'location_id' => $id,
                'error' => $e->getMessage()
            ]);

            return [
                'message' => 'business_hours_fetch_failed',
                'error' => $e->getMessage(),
                'data' => null,
            ];
        }
    }
  public function importLocation(array $data)
    {

        $response = $this->post('locations/import', $data);
        return [
          
            'data' => $response,
            'code' => 0


        ];
    }

  public function importServices(array $data)
    {

        $response = $this->post('services/import', $data);
        return [
          
            'data' => $response,
            'code' => 0


        ];
    }


    public function storeLocation(array $data)
    {
        try {
            Log::debug('storeLocation: payload', $data);
            // Step 1: Create the location
            $response = $this->post('locations', $data);
            Log::debug('storeLocation: create response', $response ?? []);

            // Ensure the response is valid and not null
            if ($response === null) {
                throw new \Exception('Received an empty response from the server.');
            }
            // Step 2: Verify the location was created successfully
            if (!isset($response['location']['id'])) {
                throw new \Exception('Failed to create location. Raw: ' . json_encode($response));
            }

            // Step 3: Get the location ID from the response
            $locationId = $response['location']['id'];

            // Step 4: Assign services to the created location
            if (isset($data['services']) && is_array($data['services'])) {
                $data_assign = [
                    'location_id' => $locationId,
                    'services' => $data['services'],
                    'brand_id' => $data['brand_id'],
                ];
                // Assign the service to the location


                $services = $this->post('assign-locations-services', $data_assign);
                Log::debug('storeLocation: assign services response', $services ?? []);
            }

            // Step 5: Assign therapists to the created location
            if (isset($data['therapists']) && is_array($data['therapists'])) {
                $data_therapist = [
                    'location_id' => $locationId,
                    'therapists' => $data['therapists'],
                    'brand_id' => $data['brand_id'],
                ];

                $therapists = $this->post('assign-locations-therapist', $data_therapist);
                Log::debug('storeLocation: assign therapists response', $therapists ?? []);
            }

            // Return the response indicating success
            return [
                'message' => 'location_created_successfully',
                'data' => $response,
                'status_code' => $response['status_code'] ?? 201,
            ];
        } catch (ConnectException $e) {
            Log::error('storeLocation: connect exception', ['error' => $e->getMessage()]);
            // Catch connection exceptions
            return [
                'message' => 'Failed to connect to the server.',
                'error' => $e->getMessage(),
                'status_code' => 500,
            ];
        } catch (RequestException $e) {
            Log::error('storeLocation: request exception', [
                'error' => $e->getMessage(),
                'has_response' => method_exists($e, 'hasResponse') ? $e->hasResponse() : null,
            ]);
            // Catch other request exceptions
            return [
                'message' => 'Request error.',
                'error' => $e->getMessage(),
                'status_code' => 500,
            ];
        } catch (\Exception $e) {
            Log::error('storeLocation: general exception', [
                'error' => $e->getMessage(),
            ]);
            // Catch any general exceptions
            return [
                'message' => 'location_creation_failed',
                'error' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }


    public function updateLocation(array $data, string $id): array
    {
        $response = $this->put('locations', $data, $id);

        // Step 3: Get the location ID from the response

        // Step 4: Assign services to the created location
        if (isset($data['services']) && is_array($data['services'])) {

            $data_assign = [
                'services' => $data['services'],
                'brand_id' => $data['brand_id'],
            ];
            // Assign the service to the location
            $this->put('assign-locations-services', $data_assign, $id);
        }


        if (isset($data['therapists']) && is_array($data['therapists'])) {

            $data_therapist = [
                'therapists' => $data['therapists'],
                'brand_id' => $data['brand_id'],
            ];

            $this->put('assign-locations-therapist', $data_therapist, $id);
        }
        return [
            'message' => 'location_updated_successfully',
            'data' => $response,

        ];
    }

    public function deleteLocation(string $id): array
    {
        $response = $this->delete('locations', $id);
        $this->delete('assign-locations-services-by-location', $id);

        $this->delete('assign-locations-therapist-by-location', $id);
        return [
            'message' => 'location_deleted_successfully',
            'data' => $response,

        ];
    }

    // CATEGORY
    public function getAdminCategories()
    {
        $response = $this->get('categories');
        return [
            'message' => 'categories_fetch_success',
            'data' => $response,

        ];
    }

    public function storeAdminCategory($data): array
    {
        $response = $this->post('categories', $data);
        return [
            'message' => 'category_created_successfully',
            'data' => $response,
            'code' => 0


        ];
    }

    public function updateAdminCategory(array $data, string $ad_category)
    {
        $response = $this->put("categories", $data, $ad_category);
        return [
            'message' => 'category_updated_successfully',
            'data' => $response,
            'code' => 0

        ];
    }

    public function showAdminCategories($id)
    {
        $response = $this->get('categories/' . $id);
        return [
            'message' => 'category_fetch_success',
            'data' => $response,

        ];
    }

    public function deleteAdminCategory(string $ad_category)
    {
        $response = $this->delete("categories", $ad_category);
        return [
            'message' => 'category_deleted_successfully',
            'data' => $response,

        ];
    }



    // SERVICES
    public function getAdminService(Request $request)
    {
 	 $params = $request->all();
            $response = $this->get('services', $params);
  
        return [
            'message' => 'services_fetch_success',
            'data' => $response,

        ];
    }

    public function getAdminServiceList(Request $request)
    {
        $params = $request->all();
       
        return $this->get('getlistservice', $params);
    }

    public function showAdminService($id)
    {
        $response = $this->get('services/' . $id);
        return [
            'message' => 'service_fetch_success',
            'data' => $response,

        ];
    }







    public function getAvailableTherapistsByBookingId($id)
    {
        $response = $this->get('getAvailableTherapistsByBooking/' . $id);
        return [
            'data' => $response,
        ];
    }
    public function storeAdminService($data): array
    {
        try {
            $response = $this->post('services', $data);
            return [
                'message' => 'service_created_successfully',
                'data' => $response,
                'code' => 0
            ];
        } catch (\Exception $e) {
            Log::error('internal_server_error:', ['exception' => $e->getMessage()]);
            return [
                'error' => 'Failed to create service',
                'message' => $e->getMessage(),
                'code' => 9,
            ];
        }
    }

    public function updateAdminService(array $data, string $service)
    {
        $response = $this->put("services", $data, $service);
        return [
            'message' => 'service_updated_successfully',
            'data' => $response,

        ];
    }
    public function setAvailabilityTimeByDate(array $data, string $service)
    {
        $response = $this->put("setAvailabilityTimeByDate", $data, $service);
        return [
            'data' => $response,

        ];
    }

    public function deleteAdminService(string $service)
    {
        $response = $this->delete("services", $service);
        return [
            'message' => 'service_deleted_successfully',
            'data' => $response,

        ];
    }
    public function getAvailabilityTimeByDate(string $id, string $date): array
    {
        $endpoint = sprintf('getAvailabilityTimeByDate/%s', $id);
        $response = $this->get($endpoint, ['date' => $date]);

        return [
            'data' => $response,
        ];
    }
    public function postDeleteAvailabilityTimeByDate(array $data, string $therapist)
    {
        $response = $this->put("postDeleteAvailabilityTimeByDate", $data, $therapist);
        return [
            'data' => $response,

        ];
    }

    // THERAPIST BUSY TIMES
    public function getTherapistBusyTimes(Request $request)
    {
        $params = $request->all();
        $response = $this->get('therapist-busy-times', $params);
        return [
            'message' => 'therapist_busy_times_fetch_success',
            'data' => $response,
        ];
    }

    public function getTherapistBusyTimeById(string $id)
    {
        $response = $this->get("therapist-busy-times/{$id}");
        return [
            'message' => 'therapist_busy_time_fetch_success',
            'data' => $response,
        ];
    }

    public function getTherapistBusyTimesByTherapist(Request $request, string $therapistId)
    {
        $params = $request->all();
        $response = $this->get("therapist-busy-times/therapist/{$therapistId}", $params);
        return [
            'message' => 'therapist_busy_times_fetch_success',
            'data' => $response,
        ];
    }

    public function storeTherapistBusyTime(array $data)
    {
        try {
            $response = $this->post('therapist-busy-times', $data);
            return [
                'message' => 'therapist_busy_time_created_successfully',
                'data' => $response,
                'code' => 201,
            ];
        } catch (ConnectException $e) {
            return [
                'message' => 'Network error occurred',
                'data' => [
                    'error' => $e->getMessage(),
                ],
                'code' => 500,
            ];
        } catch (RequestException $e) {
            return [
                'message' => 'Request error occurred',
                'data' => [
                    'error' => $e->hasResponse() && $e->getResponse() ? (string) $e->getResponse()->getBody() : $e->getMessage(),
                ],
                'code' => 500,
            ];
        } catch (\Throwable $th) {
            Log::error("Error creating therapist busy time: " . $th->getMessage());
            return [
                'message' => 'Failed to create therapist busy time',
                'data' => [
                    'error' => $th->getMessage(),
                ],
                'code' => 500,
            ];
        }
    }

    public function updateTherapistBusyTime(array $data, string $id)
    {
        $response = $this->put('therapist-busy-times', $data, $id);
        return [
            'message' => 'therapist_busy_time_updated_successfully',
            'data' => $response,
        ];
    }

    public function deleteTherapistBusyTime(string $id)
    {
        $response = $this->delete('therapist-busy-times', $id);
        return [
            'message' => 'therapist_busy_time_deleted_successfully',
            'data' => $response,
        ];
    }

    public function getTherapistBusyTimesByLocationAndService(Request $request)
    {
        $params = $request->all();
      
        return $this->get('therapist-busy-times/by-location-service', $params);
    }


    //////////////////////////////// RevenueTarget 
    public function getAllRevenueTargetMonthly(Request $request)
    {
        $params = $request->all();
        $response = $this->get('targets/monthly', $params);
        return $response;

    
    }


    //////////////////////////////// RevenueTarget Yearly
    public function getAllRevenueTargetYearly(Request $request)
    {
        $params = $request->all();
        $response = $this->get('targets/yearly', $params);
        return $response;

    
    }
    //////////////////////////////// RevenueTarget Weekly
    public function getAllRevenueTargetWeekly(Request $request)
    {
        $params = $request->all();
        $response = $this->get('targets/weekly', $params);
        return $response;

    
    }



    // Store a new service group
    public function storeMonthlyTarget(array $data)
    {
	
        $response = $this->post('targets/monthly', $data);
        return [
    
            'data' =>$response
 


        ];
    }

    // Store a new service group





 public function updateMonthlyTarget(array $data)
    {

        $response = $this->post('targets/updateMonthlyTarget', $data);
        return [
  
            'data' => $response,
     


        ];
    }

    // Show a specific service group
    public function showRevenueTarget($id)
    {
        $response = $this->get("revenue/targets/{$id}");
        return [
            'message' => 'targets_fetch_success',
            'data' => $response,

        ];
    }

    // Update an existing revenue
    public function updateRevenueTarget(array $data, $id)
    {
        $response = $this->put('revenue/targets', $data, $id);
        return [
            'message' => 'targets_updated_successfully',
            'data' => $response,

        ];
    }

    // Delete a service group
    public function deleteRevenueTarget($id)
    {
        $response = $this->delete("revenue/targets", $id);
        return [
            'message' => 'targets_deleted_successfully',
            'data' => $response,

        ];
    }

    // ROLES
    public function getRoles(Request $request)
    {
        try {
            $params = $request->all();
            $response = $this->get('roles', $params);
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Roles fetched successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch roles'
            ];
        }
    }

    public function createRole(array $data)
    {
        try {
            $response = $this->post('roles', $data);
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Role created successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to create role'
            ];
        }
    }
    
    public function getRole(string $id)
    {
        try {
            $response = $this->get("roles/{$id}");
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Role fetched successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch role'
            ];
        }
    }

    public function updateRole(string $id, array $data)
    {
        try {
            $response = $this->put('roles', $data, $id);
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Role updated successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to update role'
            ];
        }
    }

    public function deleteRole(string $id)
    {
        try {
            $response = $this->delete('roles', $id);
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Role deleted successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to delete role'
            ];
        }
    }

    public function restoreRole(string $id)
    {
        try {
            $response = $this->post("roles/{$id}/restore");
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Role restored successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to restore role'
            ];
        }
    }

    public function getRolesByTenant(string $tenantId)
    {
        try {
            $response = $this->get("roles/tenant/{$tenantId}");
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Roles by tenant fetched successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch roles by tenant'
            ];
        }
    }
    
    public function getSystemRoles()
    {
        try {
            $response = $this->get('roles/system/all');
            return [
                'success' => true,
                'data' => $response,
                'message' => 'System roles fetched successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch system roles'
            ];
        }
    }

    // PERMISSIONS
    public function getPermissions(Request $request)
    {
        $params = $request->all();
        $response = $this->get('permissions', $params);
        return $response;
    }

    public function createPermission(array $data)
    {
        $response = $this->post('permissions', $data);
        return $response;
    }

    public function getPermission(string $id)
    {
        $response = $this->get("permissions/{$id}");
        return $response;
    }

    public function updatePermission(string $id, array $data)
    {
        $response = $this->put('permissions', $data, $id);
        return $response;
    }

    public function deletePermission(string $id)
    {
        $response = $this->delete('permissions', $id);
        return $response;
    }

    public function syncFromTree(array $data)
    {
        $response = $this->put('permissions/sync-from-tree', $data, '');
        return $response;
    }

    // USER-PERMISSIONS
    public function getUserPermissions(string $userId)
    {
        return $this->get("users/{$userId}/permissions");
    }

    public function grantUserPermission(string $userId, array $data)
    {
        return $this->post("users/{$userId}/permissions", $data);
    }

    public function revokeUserPermission(string $userId, string $permissionId)
    {
        return $this->delete("users/{$userId}/permissions", $permissionId);
    }

    // Wrapper to forward arbitrary payload (supports tree payload like role sync)
    public function syncUserPermissions(string $userId, array $payload)
    {
        return $this->put('users/' . $userId . '/permissions/sync', $payload, '');
    }

    // USER ROLE UPDATE
    public function updateUserRole(string $userId, string $roleId)
    {
        return $this->put('user-roles', [
            'role_id' => $roleId,
        ], $userId);
    }

    // ROLE-PERMISSIONS
    public function getRolePermissions(string $roleId)
    {
        try {
            $response = $this->get("roles/{$roleId}/permissions");
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Role permissions fetched successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch role permissions'
            ];
        }
    }

    public function syncRolePermissions(string $roleId, array $permissionCodes, bool $replace = true)
    {
        try {
            // Transform permission codes to permissions object
            $permissions = [];
            foreach ($permissionCodes as $code) {
                $permissions[$code] = true;
            }
            
            // Use BaseService::put(endpoint, data, id_suffix) where id_suffix is appended to endpoint
            $response = $this->put('roles', [
                'permissions' => $permissions,
            ], $roleId . '/permissions');
            
            return [
                'success' => true,
                'data' => $response,
                'message' => 'Role permissions synced successfully'
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to sync role permissions'
            ];
        }
    }

    // USER AND ROLE MANAGEMENT
    public function getAllUsersAndRoles(Request $request)
    {
        try {
            $params = $request->all();
            $response = $this->get('user-roles', $params);
            return $response;
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch users and roles'
            ];
        }
    }

    public function getUsersAndRolesStats(Request $request)
    {
        try {
            $params = $request->all();
            $response = $this->get('user-roles/stats', $params);
            return $response;
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch users and roles statistics'
            ];
        }
    }

    // PAYMENT HISTORY
    public function getPaymentHistory($bookingId)
    {
        try {
            // Use booking-service base URI
            $bookingService = new \Eds\EdsPackage\Services\BaseService(config('eds-package.booking_base_uri'));
            $response = $bookingService->get("bookings/{$bookingId}/payment-history");
            return $response;
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch payment history'
            ];
        }
    }

    /**
     * Get super admin status for logged-in user
     */
    public function getUserSuperAdminStatus(Request $request)
    {
        try {
            $response = $this->get('roles/user/super-admin-status');
            return $response;
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch super admin status'
            ];
        }
    }
    /**get list therapist paginated */
   
    public function applyUserLocations(Request $request): array
    {
        try {
            $data = $request->validate([
                'user_id' => 'required|uuid',
                'location_ids' => 'required|array',
                'location_ids.*' => 'required|uuid',
            ]);

            $response = $this->post('users/apply-locations', $data);
            return $response;
        } catch (\Illuminate\Validation\ValidationException $e) {
            return [
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ];
        } catch (\Exception $e) {
            Log::error('AdminService@applyUserLocations error', [
                'error' => $e->getMessage(),
            ]);
            return [
                'success' => false,
                'message' => 'Failed to apply locations',
                'error' => $e->getMessage(),
            ];
        }
    }

    public function getListTherapistsPaginated(Request $request)
    {
        try {
            // For GET requests, query parameters are in $request->query()
            $params = $request->query();
          
            return $this->get('therapists/getlisttherapists', $params);
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch users and roles statistics'
            ];
        }
    }
    
}
