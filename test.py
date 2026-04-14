import base64
import copy
import hashlib
import struct
import sys

from Cryptodome.Cipher import AES
from imapclient import imap_utf7


def decode_fox_mail_v7_mail_account(file_path):
    def decode_fox_mail_v7_mail_account_ex(file_content, find_str):
        datas = []

        pos = 0
        find_str_len = len(find_str)

        while True:
            pos = file_content.find(find_str, pos)
            if pos == -1:
                break

            pos += find_str_len + 3
            data_len = file_content[pos:pos + 4]
            data_len = struct.unpack('=I', data_len)[0]
            if data_len <= 512:
                pos += 4
                data = file_content[pos:pos + data_len]
                datas.append(data)

        return datas

    with open(file_path, 'rb') as f:
        file_content = f.read()

        box_list = decode_fox_mail_v7_mail_account_ex(file_content, b'ServerBoxName\0')
        for box in box_list:
            folder_name = imap_utf7.decode(box)
            print(folder_name)

        find_account_str = b'Account\0'
        account_list = decode_fox_mail_v7_mail_account_ex(file_content, find_account_str)

        password_list = []
        find_password_str = b'Password\0'
        password_hash_list = decode_fox_mail_v7_mail_account_ex(file_content, find_password_str)
        if len(password_hash_list) > 0:
            key = bytearray(b'~F@7%m$~')

            for password_hash in password_hash_list:
                password_hash_len = int(len(password_hash) / 2)
                cast_password_hash = bytearray()
                for i in range(password_hash_len):
                    h = bytes.fromhex(password_hash[i*2:i*2+2].decode())
                    h = int.from_bytes(h, sys.byteorder)
                    cast_password_hash.append(h)

                while len(cast_password_hash) > len(key):
                    new_key = key[:]
                    new_key[len(key):] = key[:]
                    key = new_key

                password = copy.deepcopy(cast_password_hash)
                for i in range(1, len(cast_password_hash)):
                    password[i - 1] = cast_password_hash[i] ^ key[i - 1]

                cast_password_hash[0] ^= 0x71
                for i in range(len(password)):
                    if password[i] - cast_password_hash[i] < 0:
                        password[i] = password[i] + 0xFF - cast_password_hash[i]
                    else:
                        password[i] = password[i] - cast_password_hash[i]

                password_list.append(password.decode())

    print(f'account: {account_list}')
    print(f'password: {password_list}')

def test_aes():
    try:
        iv = bytes.fromhex('53aa80bd90a4c18045a49c4eac2528aa')
        enc_data = bytes.fromhex('BDAD2364FED9813EB9616F1285216E108C9798BCD0777BE4')
        auth_tag = bytes.fromhex('7BC76B1ACBFF2A4F957A92BEFF54523B')
        secret_key = bytes.fromhex('6f0239b304f1ee2b56716c85576547016386b589bdb846f43e204d87ed9d29df')
        aes_cipher = AES.new(secret_key, AES.MODE_GCM, iv)
        dec_data = aes_cipher.decrypt_and_verify(enc_data, auth_tag)
        # dec_data = aes_cipher.decrypt(enc_data)
        print(dec_data)
    except Exception as e:
        print(str(e))

if __name__ == '__main__':
    # 945084137d2c855d54182d50d32e6ebd
    md5 = hashlib.md5('fd0f892c9c7'.encode('utf-8')).hexdigest()

    base64_str = 'eyJuYW1lIjoixM++qc3YvefQxc+ivLzK9dPQz965q8u+IiwibG9jeCI6MTMyMzM5MzIsImxvY3kiOjM3NDM1ODZ9'
    data = base64.b64decode(base64_str.encode())
    data = data.decode('gbk')

    test_aes()

    file_path = r'C:\Foxmail 7.2\Storage\danjing23615@163.com(1)\Accounts\Account.rec0'
    decode_fox_mail_v7_mail_account(file_path)
