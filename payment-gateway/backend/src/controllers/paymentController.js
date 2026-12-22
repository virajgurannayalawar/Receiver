const Transaction = require('../models/Transaction');
const axios = require('axios');
const mongoose = require('mongoose');
const { signRequest } = require('../../utils/hmac');

/**
 * 1. Create QR code payload & store pending transaction in MongoDB
 */
const createQR = async (req, res) => {
  try {
    const { pickupId, amount } = req.body;
    const Amount = Number(amount);
    const PickupId = String(pickupId);

    if (!PickupId || Amount === undefined || Amount === null) {
      return res.status(400).json({
        success: false,
        message: 'pickupId and amount are required',
      });
    }


    //  atomic creation of QR
    let transaction = await Transaction.findOneAndUpdate(
      {
    pickupId: PickupId,

    },
    {$setOnInsert: {
      pickupId: PickupId,
      amount:Amount,
      currency: 'INR',
      status: [{ state: "PENDING" } ]
    }
    }
    ,
    {
      upsert:true
    });

    if(transaction){
      const latestStatus = transaction.status.at(-1)?.state;
    if(latestStatus==="SUCCESS"){
      return res.status(409).json({message:"This payment has already been completed"})

    }else if(latestStatus==="PENDING"){
      return res.status(409).json({message:"An active QR code already exists for this order. Please complete or wait for it to expire."})
    }else if(latestStatus==="FAILED"){ 

      
      const updated=await Transaction.findOneAndUpdate(
        {_id:transaction._id,
          $expr:{
            $eq:[{$last:"$status.state"},"FAILED"]
          }
 
        },
        {
          $push: { status: { state: "PENDING" } }
        },
        {
          new:true
        }
      )

      if(!updated){
      return res.status(409).json({message:"An active QR code already exists for this order. Please complete or wait for it to expire."})
      }
    }
   } 


  transaction=await Transaction.findOne({pickupId:pickupId});
  if(transaction)  {
 // Format QR payload exactly as requested
    const Payload = {
      pickupId: pickupId,
      transactionId: transaction._id.toString(),
      amount: Amount,
      currency: 'INR',
      timestamp: Date.now(),
    };

    const finalQrString = JSON.stringify(Payload);

    return res.status(201).json({
      success: true,
      qrString: finalQrString,
      transactionId: transaction._id,
      pickupId: PickupId,
      amount: Amount,
      status: "PENDING",
    });

  } 

   
  } catch (error) {
    console.error('Error creating QR:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate QR code',
      error: error.message,
    });
  }
};

 
const processPayment = async (req, res) => {
  try {
    const { transactionId, status } = req.body;

    if (!transactionId || !status) {
      return res.status(400).json({
        success: false,
        message: 'transactionId and status are required',
      });
    }
    if (!mongoose.isValidObjectId(transactionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid transactionId',
      });
    }

    const paymentStatus = String(status).toUpperCase();
    if (!['SUCCESS', 'FAILED'].includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'status must be success or failed',
      });
    }
 
    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: transactionId,      
      },
      {
        $push: {
          status: { state: paymentStatus },
        },
      },
      { new: true }
    );

    if (!transaction){
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
      }
 
    const path="/api/psp/transactionUpdate";
    const merchantUrl =process.env.MERCHANT_URL;
    let webhookStatus = 'not_configured';
    const rawBody={
            transactionId: transaction._id.toString(),
            pickupId: transaction.pickupId,
            amount: transaction.amount,
            currency: transaction.currency,
            status:paymentStatus,
            timestamp: Date.now(),
          };

    if (merchantUrl) {
      console.log(transaction.pickupId)
      try {
        console.log(`Sending webhook notification to Delivery App at: ${merchantUrl}`);
        await axios.post(
          `${merchantUrl}${path}`,
          rawBody
           ,  
          {
            headers:{
              ...signRequest({
                method: 'POST',
                path,
                rawBody: JSON.stringify(rawBody),
              })
            },
            timeout: 10000
          }
        );
        webhookStatus = 'delivered';
        console.log(`Webhook sent successfully to ${merchantUrl}`);
      } catch (webhookError) {
        console.error('Webhook sending failed:', webhookError.message);
        webhookStatus = `failed: ${webhookError.message}`;
      }
    }

    return res.status(200).json({
      success: true,
      message: `Transaction status updated to ${paymentStatus}`,
      transaction,
      webhookStatus,
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process payment',
      error: error.message,
    });
  }
};

/**
 * 3. Fetch transaction status by ID
 */
const getTransactionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    return res.status(200).json({
      success: true,
      transaction,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

module.exports = {
  createQR,
  processPayment,
  getTransactionStatus,
};
