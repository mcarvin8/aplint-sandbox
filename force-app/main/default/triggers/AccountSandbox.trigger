trigger AccountSandbox on Account (before insert) {
    for (Account record : Trigger.new) record.Description = 'Sandbox';
}
