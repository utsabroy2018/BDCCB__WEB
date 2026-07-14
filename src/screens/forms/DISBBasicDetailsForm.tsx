import React, { useContext, useEffect, useState } from 'react'

import { Alert, Linking, PermissionsAndroid, Platform, SafeAreaView, ScrollView, StyleSheet, ToastAndroid, TouchableOpacity, View } from 'react-native'
import { Checkbox, Icon, IconButton, RadioButton, Text } from "react-native-paper"
import { usePaperColorScheme } from '../../theme/theme'
import { Divider, List } from 'react-native-paper'
import InputPaper from '../../components/InputPaper'
import MenuPaper from '../../components/MenuPaper'
import ButtonPaper from '../../components/ButtonPaper'
import axios from 'axios'
import { ADDRESSES } from '../../config/api_list'
import { loginStorage } from '../../storage/appStorage'
import { CommonActions, useIsFocused, useNavigation } from '@react-navigation/native'
import navigationRoutes from '../../routes/routes'
import useGeoLocation from '../../hooks/useGeoLocation'
import RadioComp from '../../components/RadioComp'
import DatePicker from 'react-native-date-picker'
import { formattedDate } from '../../utils/dateFormatter'
import { useEscPosPrint } from "../../hooks/useEscPosPrint"
import { BASE_URL } from '../../config/config'
import dayjs from 'dayjs'
import { AppStore } from '../../context/AppContext'
import { disableCondition } from '../../utils/disableCondition'
import { KeyboardAvoidingView } from "react-native";

const DISBBasicDetailsForm = ({ fetchedData, branchCode}) => {
    const theme = usePaperColorScheme()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const [hasBeforeUpnapproveTransDate, setHasBeforeUpnapproveTransDate] = useState(false);
    const loginStore = JSON.parse(loginStorage?.getString("login-data") ?? "")

    const { location, error } = useGeoLocation()
    const [geolocationFetchedAddress, setGeolocationFetchedAddress] = useState(() => "")
    const [errMsg, setErrMsg] = useState(() => "")
    const [openDate2, setOpenDate2] = useState(() => false)
    const [openDate, setOpenDate] = useState(() => false)
    const { handlePrint } = useEscPosPrint()
    // const [remainDisburseAmt, setRemainDisburseAmt] = useState('');

    // const [members, setMembers] = useState([
    // {
    //     id: 1,
    //     member_name: "",
    //     disb_amt: "",
    //     gp_leader_flag: 'Y',
    // },
    // ]);

    const [members_1stLoad, setMembers_1stLoad] = useState([]);
    const [members, setMembers] = useState([]);



    const [loading, setLoading] = useState(() => false)

    const [formData, setFormData] = useState({

        period: "",
        curr_roi: "",
        penal_roi: "",
        disb_dt: new Date(),
    })

    const apiMembers = [
  { member_id: "M001", member_name: "Ram Kumar" },
  { member_id: "M002", member_name: "Rahim Ali" },
  { member_id: "M003", member_name: "Raj Sekhar" },
  ];


    // useEffect(() => {
    //   const formatted = members_1stLoad.map((item, index) => ({
    //     id: index + 1,
    //     member_id: item.member_id,
    //     member_name: item.member_name,
    //     disb_amt: "",
    //     approve_member: "N", // checkbox
    //   }));

    //   setMembers(formatted);
    // }, []);

    const toggleMember = (id: number) => {
  setMembers(prev =>
    prev.map(item =>
      item.id === id
        ? {
            ...item,
            approve_member: item.approve_member === "Y" ? "N" : "Y",
            disb_amt:
              item.approve_member === "Y" ? "" : item.disb_amt,
          }
        : item
    )
  );
};

    

   

    const handleFormChange = (field: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }))
    }
   

    const requestBluetoothPermissions = async () => {
        if (Platform.OS === 'android') {
            try {
                const granted = await PermissionsAndroid.requestMultiple([
                    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
                    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
                    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
                ]);

                if (
                    granted['android.permission.BLUETOOTH_SCAN'] === PermissionsAndroid.RESULTS.GRANTED &&
                    granted['android.permission.BLUETOOTH_CONNECT'] === PermissionsAndroid.RESULTS.GRANTED
                ) {
                    console.log('Bluetooth permissions granted.');
                } else {
                    console.log('Bluetooth permissions denied.');
                }
            } catch (err) {
                console.error(err);
            }
        }
    };

    const requestNearbyDevicesPermission = async () => {
        if (Platform.OS === 'android') {
            try {
                const granted = await PermissionsAndroid.request(
                    PermissionsAndroid.PERMISSIONS.NEARBY_WIFI_DEVICES
                );
                if (granted === PermissionsAndroid.RESULTS.GRANTED) {
                    console.log('Nearby devices permission granted.');
                } else {
                    console.log('Nearby devices permission denied.');
                }
            } catch (err) {
                console.error(err);
            }
        }
    };

    const requestPermissions = async () => {
        await requestBluetoothPermissions();
        await requestNearbyDevicesPermission();
    };

    useEffect(() => {
        // requestPermissions()
    }, [])

    	

       const getClientIP = async () => {
		const res = await fetch("https://api.ipify.org?format=json")
		const data = await res.json()
		return data.ip
	}

    const newDisbursement = async () => {
    // if (hasBeforeUpnapproveTransDate) {
    //     ToastAndroid.show(`There are unapproved ${errMsg} before this date. Please check and try again.`, ToastAndroid.SHORT)
    //     return;
    // }

    const selected = members.filter(m => m.approve_member === "Y");

  if (selected.length === 0) {
    Alert.alert("Validation", "Please select at least one member");
    return;
  }

  const invalidAmount = selected.find(
    m => !m.disb_amt || Number(m.disb_amt) <= 0
  );

  if (invalidAmount) {
    Alert.alert(
      "Validation",
      "Please enter a valid amount for selected member(s)"
    );
    return;
  }

  const payload_member = selected.map(m => ({
    member_id: m.member_id,
    loan_id: 0,
    member_name: m.member_name,
    disb_amt: Number(m.disb_amt),
    approve_member: m.approve_member,
  }));

  console.log("Submit Payload:", payload_member, 'llllllll', selected);


  setLoading(true)

    const ip = await getClientIP()

    const formattedDate = new Date(formData.disb_dt).toISOString().split("T")[0];

    const creds = {
    group_code: loginStore?.emp_id,
    tenant_id: loginStore?.tenant_id,
    branch_id: loginStore?.brn_code,
    period: formData?.period,
    curr_roi: formData?.curr_roi,
    penal_roi: formData?.penal_roi,
    // disb_dt: new Date(formData.disb_dt).toLocaleDateString("en-GB"),
    disb_dt: formattedDate,
    members: payload_member,
    created_by: loginStore?.emp_id,
    ip_address: ip,
    }
    
    console.log('start',  creds, "RESSSSSsssssssssssssssssssssssssss")

    // return;

    await axios.post(ADDRESSES.SAVE_SHG_MEMBER_DISBURS, creds, {
    headers: {
    Authorization: loginStore?.token, // example header
    "Content-Type": "application/json", // optional
    }
    }
    ).then(async res => {
    
    if(res?.data?.success){
    Alert.alert("Alert", res?.data?.msg, [
    { text: "Back", onPress: () => navigation.goBack() }
    ], {
    cancelable: false
    })
    return
    }
    ToastAndroid.show("Disbursment Done.", ToastAndroid.SHORT)
    // await handlePrint(res?.data?.msg)

    navigation.dispatch(
    CommonActions.navigate({
    name: navigationRoutes.homeScreen,
    params: {
    resultData: res?.data?.msg,
    not_inserted_row: res?.data?.not_inserted_row,
    },
    }),
    )

    }).catch(err => {
    ToastAndroid.show("Some error occurred while submitting EMI.", ToastAndroid.SHORT)
    })
    setLoading(false)
    }

    useEffect(() => {
		if(loginStore?.user_type == 'S'){
			remainingDisburseAmt()
		}
		
	}, [])

       const remainingDisburseAmt = async () => {
        // if (hasBeforeUpnapproveTransDate) {
        //     ToastAndroid.show(`There are unapproved ${errMsg} before this date. Please check and try again.`, ToastAndroid.SHORT)
        //     return;
        // }
        setLoading(true)

        const ip = await getClientIP()

        const creds = {
            tenant_id: loginStore?.tenant_id,
            branch_shg_id : loginStore?.emp_id,
            loan_to : loginStore?.user_type,
			}


      
        // console.log("PAYLOAD---RECOVERY", creds, 'PPPPPPPPPPPPPPP', loginStore)
        // return
        
        await axios.post(ADDRESSES.FETCH_MEMBERS_DETAILS, creds, {
            headers: {
                Authorization: loginStore?.token, // example header
                "Content-Type": "application/json", // optional
            }
        }
        
        ).then(async res => {
            // console.log(loginStore?.user_type, "RESSSSSssssssssssssssssssssssssssssssssssss", res)
            if(res?.data?.success){
            console.log(loginStore?.user_type, "RESSSSSssssssssssssssssssssssssssssssssssss", res?.data?.loan_amount, 'enddddddddddddd')
              if(res?.data?.data.length > 0){
                // setRemainDisburseAmt(res?.data?.loan_amount)
                // setMembers_1stLoad(res?.data?.data)
                const formatted = res?.data?.data?.map((item:any, index:any) => ({
                id: index + 1,
                member_id: item.member_id,
                member_name: item.member_name,
                disb_amt: "",
                approve_member: "N", // checkbox
              }));

              setMembers(formatted);
              } else {
                // setRemainDisburseAmt("0")
              }
                
            }

        }).catch(err => {
            ToastAndroid.show("Some error occurred while submitting EMI.", ToastAndroid.SHORT)
        })
        setLoading(false)
    }



const totalDisbAmt = members.reduce(
  (sum, item) => sum + Number(item.disb_amt || 0),
  0
);


const removeRow = (id) => {
  setMembers(prev => prev.filter(item => item.id !== id));
};

const canAddMember = () => {
// return Number(totalDisbAmt) <= Number(remainDisburseAmt);
// if(Number(totalDisbAmt) >= Number(remainDisburseAmt)){
  //   if (Number(totalDisbAmt) > Number(remainDisburseAmt)) {
  //   return false;
  // }

    if (members.length === 0) return true;

  const last = members[members.length - 1];
  return (
    last.member_name?.trim().length > 0 &&
    last.disb_amt?.trim().length > 0
  );

// }
  
};



const addRow = () => {
  setMembers(prev => [
    ...prev,
    {
      id: prev.length + 1,
      member_name: "",
      disb_amt: "",
    //   gp_leader_flag: false,
    gp_leader_flag: "N",
    },
  ]);
};


const selectMember = (id:any) => {
  setMembers(prev =>
    prev.map(item => ({
      ...item,
    //   gp_leader_flag: item.id === id,
    gp_leader_flag: item.id === id ? "Y" : "N",
    }))
  );
};

const isToday = (someDate: Date) => {
        const today = new Date()
        return (
            someDate.getDate() === today.getDate() &&
            someDate.getMonth() === today.getMonth() &&
            someDate.getFullYear() === today.getFullYear()
        )
    }

useEffect(() => {
  const currRoi = Number(formData.curr_roi);

  if (!isNaN(currRoi) && currRoi > 0) {
    handleFormChange("penal_roi", String(currRoi + 2));
  } else {
    handleFormChange("penal_roi", "");
  }
}, [formData.curr_roi]);



// const apiMembers = [
//   { member_id: "M001", member_name: "Ram Kumar" },
//   { member_id: "M002", member_name: "Rahim Ali" },
//   { member_id: "M003", member_name: "Raj Sekhar" },
// ];

// const [members_, setMembers_] = useState([]);

// useEffect(() => {
//   const formatted = apiMembers.map(item => ({
//     ...item,
//     checked: false, // 👈 checkbox state
//   }));
//   setMembers_(formatted);
// }, []);

// const toggleMember = (member_id:any) => {
//   // console.log(member_id, 'member_idmember_idmember_idmember_idmember_id');
  
//   const updated = members_.map(item =>
//     item.member_id === member_id
//       ? { ...item, checked: !item.checked }
//       : item
//   );
//   setMembers_(updated);
// };

// const toggleMember = (id: number) => {
//   setMembers(prev =>
//     prev.map(item =>
//       item.id === id
//         ? {
//             ...item,
//             gp_leader_flag: item.gp_leader_flag === "Y" ? "N" : "Y",
//             disb_amt:
//               item.gp_leader_flag === "Y" ? "" : item.disb_amt, // optional
//           }
//         : item
//     )
//   );
// };



    return (
        <SafeAreaView>
            <KeyboardAvoidingView
            style={{ flex: 1 }}
            // behavior={Platform.OS === "ios" ? "padding" : "height"}
            // keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
            >
            <ScrollView 
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 120 }}
            // showsVerticalScrollIndicator={false}
            style={{
                backgroundColor: theme.colors.background,
            }}>
                <View style={{
                    paddingBottom: 50,
                    gap: 14
                }}>
                    
                    <InputPaper 
                    label="Group Name" keyboardType="default" 
                    leftIcon='account-group'
                    value={loginStore.emp_name}
                    onChangeText={(txt: any) => handleFormChange("emp_name", txt)} 
                    customStyle={{
                    backgroundColor: theme.colors.background,
                    }} disabled />

                    

                  


                    {/* <InputPaper 
                    label="Disburse Date *" keyboardType="default" 
                    leftIcon='calendar'
                    value={new Date(formData.disb_dt).toLocaleDateString("en-GB")} 
                    onChangeText={(txt: any) => handleFormChange("disb_dt", txt)} 
                    disabled
                    customStyle={{
                    backgroundColor: theme.colors.background,
                    }} /> */}
                    

                    <ButtonPaper
                        textColor={theme.colors.primary}
                        onPress={() => setOpenDate(true)}
                        mode="elevated"
                        icon="calendar"
                        // disabled={disableCondition(approvalStatus, branchCode)}
                        >
                        {/* CHOOSE DOB: {formData.dob?.toLocaleDateString("en-GB")} */}
                        {/* Choose Disbursment Date {isToday(formData.disb_dt) ? "*" : formData.disb_dt?.toLocaleDateString("en-GB")} */}
                        Choose Disbursment Date {formData.disb_dt?.toLocaleDateString("en-GB")}
                    </ButtonPaper>

                    <DatePicker
                    modal
                    mode="date"
                    // minimumDate={new Date(new Date().setFullYear(new Date().getFullYear() - 55))}
                    // maximumDate={new Date(new Date().setFullYear(new Date().getFullYear() - 18))}
                    maximumDate={new Date()} 
                    open={openDate}
                    date={formData.disb_dt}
                    onConfirm={date => {
                    setOpenDate(false)
                    handleFormChange("disb_dt", date)
                    }}
                    onCancel={() => {
                    setOpenDate(false)
                    }}
                    />

                    {/* <DatePicker
                    modal
                    mode="date"
                    open={openDate2}
                    date={formData.disb_dt ? new Date(formData.disb_dt) : new Date()}
                    onConfirm={(date) => {
                        setOpenDate2(false);
                        handleFormChange("disb_dt", date.toISOString()); // keep string
                    }}
                    onCancel={() => setOpenDate2(false)}
                    /> */}


                    <InputPaper 
                    label="Period (In Month) *" keyboardType="number-pad" 
                    leftIcon='calendar'
                    value={formData.period} 
                    onChangeText={(txt: any) => handleFormChange("period", txt)} 
                    customStyle={{
                    backgroundColor: theme.colors.background,
                    }} />

                    <InputPaper 
                    label="Current ROI *" keyboardType="number-pad" 
                    leftIcon='percent'
                    value={formData.curr_roi} 
                    onChangeText={(txt: any) => handleFormChange("curr_roi", txt)} 
                    customStyle={{
                    backgroundColor: theme.colors.background,
                    }} />

                    <InputPaper 
                    label="Ovd ROI *" keyboardType="number-pad" 
                    leftIcon='percent'
                    value={formData.penal_roi} 
                    onChangeText={(txt: any) => handleFormChange("penal_roi", txt)} 
                    customStyle={{
                    backgroundColor: theme.colors.background,
                    }} />


{/* <View>
    <Text>{JSON.stringify(loginStore, null, 2)} </Text>
     <Text>{JSON.stringify(formData, null, 2)} </Text>
     <Text>{JSON.stringify(members, null, 2)} </Text>
</View> */}



  {/* <View>
  {loginStore?.user_type === "S" && (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#ECFDF5", // emerald-50
        borderColor: "#6EE7B7",     // emerald-300
        borderWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
        elevation: 2,              // shadow (Android)
      }}
    >
      <Text
        style={{
          fontSize: 14,
          fontWeight: "500",
          color: "#065F46",         // emerald-800
          marginRight: 6,
        }}
      >
        Balance:
      </Text>

      <Text
        style={{
          fontSize: 16,
          fontWeight: "600",
          color: "#065F46",
        }}
      >
        ₹{Number(remainDisburseAmt)?.toLocaleString("en-IN")}
      </Text>
    </View>
  )}
</View> */}




<View style={{ padding: 5 }}>

  {/* Title */}
  <Text
    style={{
      fontSize: 16,
      fontWeight: "700",
      marginBottom: 10,
      color: theme.colors.primary,
    }}
  >
    Member List
  </Text>
{members.map(item => (
  <View
    key={item.id}
    style={{
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 8,
    }}
  >
    {/* Checkbox */}
    <Checkbox
      status={item.approve_member === "Y" ? "checked" : "unchecked"}
      onPress={() => toggleMember(item.id)}
    />

    {/* Member Name */}
    <InputPaper
      label="Member"
      value={item.member_name}
      onChangeText={(txt: any) => handleFormChange("member_name", txt)} 
      disabled
      customStyle={{
        backgroundColor: theme.colors.background,
        marginRight: 6,
        flex: 2.5,
        fontSize: 13,
      }}
    />

    {/* Amount */}
    <InputPaper
      label="Amount"
      keyboardType="numeric"
      // onChangeText={(txt: any) => handleFormChange("member_name", txt)} 
      // disabled
      value={item.disb_amt}
      onChangeText={(txt) => {
        setMembers(prev =>
          prev.map(m =>
            m.id === item.id
              ? { ...m, disb_amt: txt }
              : m
          )
        );
      }}
      customStyle={{
        backgroundColor: theme.colors.background,
        flex: 1.2,
        fontSize: 13,
      }}
    />
  </View>
))}

{/* Total Amount */}

{/* <View>
    <Text>{JSON.stringify(totalDisbAmt, null, 2)} </Text>
     <Text>{JSON.stringify(remainDisburseAmt, null, 2)} </Text>
     <Text>{JSON.stringify(Number(totalDisbAmt) > Number(remainDisburseAmt), null, 2)} </Text>
</View> */}
  <View style={{ alignItems: "flex-end" }}>
    <Text style={{ fontSize: 12, color: theme.colors.error }}>
      Total Amount
    </Text>

    <Text
      style={{
        fontSize: 14,
        fontWeight: "600",
        color:
          theme.colors.primary,
      }}
    >
      ₹ {totalDisbAmt.toLocaleString()}
    </Text>
  </View>

</View>



                    

                    


                    <ButtonPaper icon="cash-register" mode="contained" onPress={() => {
                            Alert.alert(`Submit Disbursment?`, `Are you sure, you want to submit?`, [{
                                onPress: () => null,
                                text: "No"
                            }, {
                                onPress: async () => await newDisbursement(),
                                text: "Yes"
                            }])

                        }} loading={loading} 
                        disabled={formData?.period === "" || formData?.curr_roi === "" || formData?.penal_roi === "" || loading}
                        >
                            
                            {!loading ? "Submit Disbursment" : "DON'T CLOSE THIS PAGE..."}
                        </ButtonPaper>

                    

                    

                </View>
            </ScrollView>
            </KeyboardAvoidingView>

        </SafeAreaView>
    )
}

export default DISBBasicDetailsForm

const styles = StyleSheet.create({})