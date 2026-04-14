import argparse
import os
import signal
import subprocess
import sys
import time

import frida


def start_hook(args: argparse.ArgumentParser):
    def on_message(message, data):
        """Callback for errors and messages sent from Frida-injected JavaScript.
        Logs captured packet data received from JavaScript to the console and/or a
        pcap file. See https://www.frida.re/docs/messages/ for more detail on
        Frida's messages.
        Args:
          message: A dictionary containing the message "type" and other fields
              dependent on message type.
          data: The string of captured decrypted data.
        """

        if message["type"] == "error":
            print(message)
            return

        print(message['payload'])

    try:
        # device = frida.get_device_manager().enumerate_devices()
        local = frida.get_local_device()
        # a = local.get_process('hello.exe')
        # print(a)
        if args.process_name:
            session = local.attach(args.process_name)
        elif args.process_pid:
            session = local.attach(int(args.process_pid))
        else:
            raise RuntimeError('Please specify either process_name or process_pid')

        print('press "ctrl+c" to stopped logging.')

        cur_dir = os.path.dirname(__file__)

        src_filepath = os.path.join(cur_dir, 'src\\windows_hook.ts')
        dst_filepath = os.path.join(cur_dir, 'out\\windows_hook.js')

        subprocess.run(rf'"{cur_dir}\node_modules\.bin\frida-compile.cmd" "{src_filepath}" -o "{dst_filepath}"')

        time.sleep(1)

        with open(dst_filepath, encoding="utf-8") as f:
            script_content = f.read()
        script = session.create_script(script_content)
        script.on("message", on_message)
        script.load()
    except Exception as e:
        print(str(e))
        exit()

    while True:
        read_data = sys.stdin.read()
        if read_data and read_data == 'exit\n':
            print('You have stopped logging.')
            session.detach()
            exit()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--process_name', help='e.g. calc.exe')
    parser.add_argument('--process_pid', help='e.g. 5687')
    args = parser.parse_args()
    args.process_pid = 17968
    start_hook(args)

