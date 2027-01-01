// Category and task data for Quick Analytics PWA
const CategoryData = {
    // Define available categories
    categories: [
        'Shuffle',
        'Knitting',
        'YouTube'
    ],

    // Define tasks for each category
    taskOptions: {
        'Shuffle': [ 'Midlife Shuffle'],
        'Knitting': [
            'Learning',
            'Jumper',
            'Socks',
            'Scrunchie'
        ],
        'YouTube': ['Planning', 'Recording', 'Editing']
    },

    // Define sub-sub-category options for each task
    subSubCategoryOptions: {       
        'Midlife Shuffle': ['On Ramp'],
        
        'Learning': ['Online Tutorial', 'Training Manual', 'Practice'],
        'Jumper': ['version 1', 'version 2'],
        'Socks': ['version 1', 'version 2'],
        'Scrunchie': ['version 1', 'version 2'],

        'Planning': ['video 1', 'video 2'],
        'Recording': ['video 1', 'video 2'],
        'Editing': ['video 1', 'video 2'],
    }
};

// Export for module systems or make available globally
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CategoryData;
} else {
    window.CategoryData = CategoryData;
}