"use strict";
setImmediate(() => {
        // Process.enumerateModules().forEach(module => {
        //     console.log(`============================\nname: ${module.name}\npath: ${module.path}\nbase: ${module.base}\n============================\n`);
        // })

        // console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');

        let hookMethod = Module.getExportByName("Kernel32.dll", 'CreateFileW');
        if (hookMethod) {
            let filePath = null;
            Interceptor.attach(hookMethod, {
                onEnter: function (args) {
                    filePath = args[0].readUtf16String();
                    if (filePath === 'C:\\Foxmail 7.2\\Storage\\danjing23615@163.com(1)\\Mails\\idList') {
                        console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');
                    }
                },
                onLeave: function (args) {
                }
            });
        } else {
            console.log('绑定失败');
        }
    },
)