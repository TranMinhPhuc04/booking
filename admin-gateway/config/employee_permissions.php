<?php
return [
    // route name => [role được phép]
    'employee.roster.view'    => ['therapist', 'sale'],
    'employee.booking.store'  => ['sale'],
    'employee.booking.index'  => ['therapist', 'sale'],
    // thêm khi cần…
];
