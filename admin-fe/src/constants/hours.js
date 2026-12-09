const business_hours = {
    Monday: { status: 'off', hours: '' },
    Tuesday: { status: 'off', hours: '' },
    Wednesday: { status: 'off', hours: '' },
    Thursday: { status: 'off', hours: '' },
    Friday: { status: 'off', hours: '' },
    Saturday: { status: 'off', hours: '' },
    Sunday: { status: 'off', hours: '' },
}

const business_hours_template_create = {
    Monday: { status: 'on', hours: '9:00 AM - 7:00 PM' },
    Tuesday: { status: 'on', hours: '9:00 AM - 7:00 PM' },
    Wednesday: { status: 'on', hours: '9:00 AM - 7:00 PM' },
    Thursday: { status: 'on', hours: '9:00 AM - 7:00 PM' },
    Friday: { status: 'on', hours: '9:00 AM - 7:00 PM' },
    Saturday: { status: 'on', hours: '9:00 AM - 7:00 PM' },
    Sunday: { status: 'off', hours: '' },
}


export {
    business_hours,
    business_hours_template_create
}