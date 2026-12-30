({
    init: function(component, event, helper) {
        $A.getEvt('c:Ready');
        $A.get('e.c:Ready').fire();
        helper.create(component);
    }
})
