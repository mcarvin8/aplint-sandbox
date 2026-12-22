@istest
private class SandboxTest {
    @IsTest
    static void checksName() {
        Integer unused;
        String name = 'Sandbox';
        if (name != null) System.assertEquals('Sandbox', name);
    }
}
